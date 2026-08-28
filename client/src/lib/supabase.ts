import { createClient } from '@supabase/supabase-js';

// Read values from Vite env variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mock-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vY2siLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4Nzg5NTMwMiwiZXhwIjoyMTAzNDcxMzAyfQ.mock-signature';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default supabase;
