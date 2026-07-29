const corsHeaders =
{
    "Access-Control-Allow-Origin": "*",
<<<<<<< HEAD:supabase/functions/users-sync/headers.ts
    "Access-Control-Allow-Headers": "Authorization, X-Client-Info, apikey, Content-Type",
=======
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
>>>>>>> OW-migration-admin-API:supabase/functions/admin-register/headers.ts
    "Content-Type": "application/json"
};

export { corsHeaders };