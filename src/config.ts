// Supabase connection details.
// The publishable key is meant to be public: it ships inside the app no matter what.
// What protects the data are the Row Level Security rules in supabase/schema.sql.
// NEVER put the secret / service_role key here.
export const SUPABASE_URL = 'https://sjhtpxhkngroahyvyuvl.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_4H8IjEfIPyQLhKkeslqZ3g_7JZmt_Pn';

// Who can wake the database when Supabase pauses it, and where.
export const ADMIN_NAME = 'Reinier';
export const SUPABASE_DASHBOARD_URL = 'https://supabase.com/dashboard/project/sjhtpxhkngroahyvyuvl';
