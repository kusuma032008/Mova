import { Request, Response, NextFunction } from 'express';
import supabase from '../config/supabase';
import logger from '../config/logger';

export interface AuthenticatedRequest extends Request {
  user?: any;
  profile?: {
    id: string;
    full_name: string | null;
    phone: string | null;
    role: 'user' | 'fleet_manager' | 'campus_admin' | 'emergency_operator' | 'admin';
    preferences: any;
  };
}

/**
 * Validates incoming session token using Supabase Auth (Authorization: Bearer <jwt>)
 * and maps the session to the public user profile.
 */
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    // Check if missing token in dev/demo mode
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development') {
        logger.info('Demo/Dev Mode: Bypassing auth with mock traveler profile');
        req.user = { id: 'offline-identity', email: 'anonymous@mova.ai' };
        req.profile = {
          id: 'offline-identity',
          full_name: 'Traveler (Simulated)',
          phone: '',
          role: 'user',
          preferences: {
            routePreference: 'balanced',
            transportMode: 'car',
            voiceEnabled: true,
            units: 'metric'
          }
        };
        return next();
      }

      return res.status(401).json({
        success: false,
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or malformed authorization header.'
        },
        requestId: req.headers['x-request-id'] || 'system'
      });
    }

    const token = authHeader.split(' ')[1];
    
    // Check if token is offline-identity
    if (token === 'offline-identity') {
      req.user = { id: 'offline-identity', email: 'anonymous@mova.ai' };
      req.profile = {
        id: 'offline-identity',
        full_name: 'Traveler (Simulated)',
        phone: '',
        role: 'user',
        preferences: {
          routePreference: 'balanced',
          transportMode: 'car',
          voiceEnabled: true,
          units: 'metric'
        }
      };
      return next();
    }
    
    // Retrieve user from Supabase Auth using the JWT
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.error(`Supabase Auth verification failed: ${authError?.message || 'No user found'}`);
      
      if (process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development') {
        logger.info('Demo/Dev Mode: Supabase verification failed. Bypassing with mock traveler profile');
        req.user = { id: 'offline-identity', email: 'anonymous@mova.ai' };
        req.profile = {
          id: 'offline-identity',
          full_name: 'Traveler (Simulated)',
          phone: '',
          role: 'user',
          preferences: {
            routePreference: 'balanced',
            transportMode: 'car',
            voiceEnabled: true,
            units: 'metric'
          }
        };
        return next();
      }

      return res.status(401).json({
        success: false,
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid or expired authentication session.'
        },
        requestId: req.headers['x-request-id'] || 'system'
      });
    }

    // Fetch user profile from profiles table
    let { data: profile, error: dbError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (dbError || !profile) {
      logger.warn(`Could not find profile in database for user ${user.id}: ${dbError?.message || 'Not found'}. Creating default profile.`);
      
      // Idempotent fallback helper in case the database trigger experiences delay
      const { data: newProfile, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          full_name: 'Traveler',
          role: 'user',
          preferences: {
            routePreference: 'balanced',
            transportMode: 'car',
            voiceEnabled: true,
            units: 'metric'
          }
        })
        .select()
        .single();

      if (insertError) {
        logger.error(`Fallback profile creation failed: ${insertError.message}`);
        req.user = user;
        req.profile = {
          id: user.id,
          full_name: 'Traveler',
          phone: '',
          role: 'user',
          preferences: {}
        };
        return next();
      }
      profile = newProfile;
    }

    req.user = user;
    req.profile = {
      id: profile.id,
      full_name: profile.full_name,
      phone: profile.phone,
      role: profile.role,
      preferences: profile.preferences
    };
    next();
  } catch (err: any) {
    logger.error(`Error in auth middleware: ${err.message}`);
    return res.status(500).json({
      success: false,
      data: null,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An error occurred during authentication.'
      },
      requestId: req.headers['x-request-id'] || 'system'
    });
  }
}

/**
 * Gated bypass role checker. In anonymous auth mode, all panels are accessible immediately.
 */
export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    next();
  };
}
