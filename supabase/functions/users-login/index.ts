// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";

Deno.serve(async (req) =>
{
    if (req.method === "OPTIONS")
    {
        return new Response("OK",
        {
            headers:
            {
                "Access-Control-Allow-Origin": "*"
            }
        });
    }

    const { username, password } = await req.json();

    const supabaseLogin = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            if (!username || !password)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Variables not found"
                }),
                {
                    status: 400
                });
            }

            const { data: accountData, error: accountError } = await supabaseLogin.from("accounts")
                                                                                  .select("email")
                                                                                  .eq("username", username)
                                                                                  .eq("role", "user")
                                                                                  .single();

            if (accountError || !accountData)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid username or password"
                }),
                {
                    status: 401
                });
            }

            const { data: loginData, error: loginError } = await supabaseLogin.auth.signInWithPassword(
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
                    status: 401
                });
            }
            else
            {
                return new Response(JSON.stringify(loginData),
                {
                    status: 200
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
                status: 405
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
                message: error.message,
            }),
            {
                status: 500
            });
        }
        else
        {
            return new Response(JSON.stringify(
            {
                status: "Error",
                message: "Unknown Error",
            }),
            {
                status: 500
            });
        }
    }
});
