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

    const supabaseUsersLogin = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { username, password } = await req.json();

            if (!username || !password)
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

			const role = username.slice(0, 5) === "admin" ? "admin" : "owner";
            const { data: accountData, error: accountError } = await supabaseUsersLogin.from("accounts")
                                                                                       .select("email")
                                                                                       .match(
                                                                                       {
                                                                                           username: username,
                                                                                           role: role
                                                                                       })
                                                                                       .single();

            if (accountError || !accountData)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid username or password"
                }),
                {
                    status: 401,
                    headers: corsHeaders
                });
            }

            const { data: loginData, error: loginError } = await supabaseUsersLogin.auth.signInWithPassword(
            {
                email: accountData.email,
                password: password
            });

            if (loginError?.code === "invalid_credentials" || loginError?.code === "email_not_confirmed")
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid username or password" 
                }),
                {
                    status: 401,
                    headers: corsHeaders
                });
            }
            else
            {
                return new Response(JSON.stringify(loginData),
                {
                    status: 200,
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
});
