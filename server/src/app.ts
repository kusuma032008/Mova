import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import apiRouter from './routes/api';
import logger from './config/logger';

dotenv.config();

const app = express();

// Set up security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS Configuration
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id', 'x-mock-user-role'],
  credentials: true
}));

// Request size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global Rate Limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP. Please try again after 15 minutes.'
    }
  }
});
app.use(globalLimiter);

// Specific stricter rate limiting for Auth & AI endpoints
const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 15, // Limit to 15 AI requests per minute
  message: {
    success: false,
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'AI request limit reached. Please wait a minute before trying again.'
    }
  }
});
app.use('/api/voice', aiLimiter);
app.use('/api/ai', aiLimiter);

// Request tracking logger middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = 'req-' + Math.random().toString(36).substring(2, 9);
  req.headers['x-request-id'] = requestId;
  logger.info(`[${req.method}] ${req.url} - Request ID: ${requestId}`);
  next();
});

// Mounting main API router
app.use('/api', apiRouter);

// Not Found Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    data: null,
    error: {
      code: 'NOT_FOUND',
      message: `Endpoint ${req.method} ${req.url} does not exist.`
    },
    requestId: req.headers['x-request-id'] || 'system'
  });
});

// Centralized Global Error Handler (Hides server stack traces in production)
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(`Unhandled server error: ${err.message}`, { stack: err.stack });

  const statusCode = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: isProduction ? 'An unexpected server error occurred. Please contact support.' : err.message
    },
    requestId: req.headers['x-request-id'] || 'system'
  });
});

export default app;
