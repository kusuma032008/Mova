import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import logger from './logger';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://mock-supabase-url.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'mock-key';

if (!process.env.SUPABASE_URL) {
  logger.warn('SUPABASE_URL environment variable is missing. Running in mock/simulation database mode.');
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  }
});

export default supabase;
