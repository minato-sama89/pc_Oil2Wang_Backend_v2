// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "./headers.ts";

Deno.serve(async (req) =>
{
    if (req.method === "OPTIONS")
    {
        return new Response("OK",
        {
            headers: corsHeaders
        });
    }

<<<<<<< HEAD:supabase/functions/users-register/index.ts
    const supabaseUsersRegister = createClient(
=======
    const supabaseAdminRegister = createClient(
>>>>>>> OW-migration-admin-API:supabase/functions/admin-register/index.ts
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { username, password, email } = await req.json();

            if (!username || !password || !email)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Variables not found"
                }),
                {
                    status: 400,
                    headers: corsHeaders
                });
            }

<<<<<<< HEAD:supabase/functions/users-register/index.ts
            const { data: registerData, error: registerError } = await supabaseUsersRegister.auth.admin.createUser(
=======
            const { data: registerData, error: registerError } = await supabaseAdminRegister.auth.admin.createUser(
>>>>>>> OW-migration-admin-API:supabase/functions/admin-register/index.ts
            {
                email,
                password,
                email_confirm: true,
                user_metadata:
                { 
                    username: username,
                    role: "owner"
                }
            });

            if (registerError?.code === "user_already_exists" || registerError?.code === "email_exists")
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Username/email already taken"
                }),
                {
                    status: 409,
                    headers: corsHeaders
                });
            }
            else if (registerError?.code === "weak_password" || registerError?.code === "validation_failed")
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Registration rejected"
                }),
                {
                    status: 403,
                    headers: corsHeaders
                });
            }
            else
            {
                return new Response(JSON.stringify(registerData),
                {
                    status: 201,
                    headers: corsHeaders
                });
            }
        }
        else
        {
            return new Response(JSON.stringify(
            {
                status: "Error",
                message: "Invalid HTTP/S method"
            }),
            {
                status: 405,
                headers: corsHeaders
            });
        }
    }
    catch (error: unknown)
    {
        if (error instanceof Error)
        {
            return new Response(JSON.stringify(
            {
                status: "Error",
                message: error.message
            }),
            {
                status: 500,
                headers: corsHeaders
            });
        }
        else
        {
            return new Response(JSON.stringify(
            {
                status: "Error",
                message: "Unknown Error"
            }),
            {
                status: 500,
                headers: corsHeaders
            });
        }
    }
})