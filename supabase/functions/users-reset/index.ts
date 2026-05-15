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

    const { username, oldpassword, newpassword } = await req.json();
    const supabaseReset = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { data: accountData, error: accountError } = await supabaseReset.from("accounts")
                                                                                  .select("email")
                                                                                  .match({"username": username, "role": "user"})
                                                                                  .single();

            if (accountError || !accountData)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "User not found"
                }),
                {
                    status: 404
                });
            }

            const { data: _loginData, error: loginError } = await supabaseReset.auth.signInWithPassword(
            {
                email: accountData.email,
                password: oldpassword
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
                const { data: resetData, error: resetError } = await supabaseReset.auth.updateUser(
                {
                    password: newpassword
                });

                if (resetError?.code === "user_not_found")
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "User not found"
                    }),
                    {
                        status: 404
                    });
                }
                else if (resetError?.code === "same_password" || resetError?.code === "weak_password")
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "New password is too weak or same with old password"
                    }),
                    {
                        status: 422
                    });
                }
                else
                {
                    return new Response(JSON.stringify(resetData),
                    {
                        status: 200
                    });
                }
            }
        }
        else
        {
            return new Response(JSON.stringify(
            {
                status: "Error",
                error: "Invalid HTTP/S method"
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
