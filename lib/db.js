import { createClient } from '@supabase/supabase-js';

// Used only in API routes (server side). The secret key never reaches the browser.
export const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);