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
            headers: {"Access-Control-Allow-Origin": "*"}
        });
    }

    const { username, password, email } = await req.json();

    const supabaseRegister = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            if (!username || !password || !email)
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

            const { data: registerData, error: registerError } = await supabaseRegister.auth.admin.createUser(
            {
                email,
                password,
                email_confirm: true,
                user_metadata:
                { 
                    username: username,
                    role: "user"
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
                    status: 409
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
                    status: 403
                });
            }
            else
            {
                return new Response(JSON.stringify(registerData),
                {
                    status: 201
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
})