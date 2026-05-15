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

    const url = new URL(req.url);
    const { username, email, password } = await req.json();

    const supabaseForget = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            if (url.pathname === "/users-forget/change-password")
            {
                const { data: forgetData, error: forgetError } = await supabaseForget.auth.updateUser(
                {
                    password: password
                });

                if (forgetError?.code === "user_not_found")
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
                else if (forgetError?.code === "same_password" || forgetError?.code === "weak_password")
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
                    return new Response(JSON.stringify(forgetData),
                    {
                        status: 200
                    });
                }
            }
            else
            {
                const { data: accountData, error: accountError } = await supabaseForget.from("accounts")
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

                if (email === accountData.email)
                {
                    const { data: forgetData, error: forgetError } = await supabaseForget.auth.resetPasswordForEmail(email, 
                    {
                        redirectTo: Deno.env.get("MAIL_REDIRECT_URL")
                    });

                    if (forgetError?.code === "over_email_send_rate_limit")
                    {
                        return new Response(JSON.stringify(
                        {
                            status: "Error",
                            message: "Rate limit exceeded"
                        }),
                        {
                            status: 429
                        });
                    }
                    else if (forgetError?.code === "bad_request")
                    {
                        return new Response(JSON.stringify(
                        {
                            status: "Error",
                            message: "Wrong email or redirect URL format"
                        }),
                        {
                            status: 400
                        });
                    }
                    else
                    {
                        return new Response(JSON.stringify(forgetData),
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
                        message: "User not found"
                    }),
                    {
                        status: 404
                    });
                }
            }
        }
        else
        {
            return new Response(JSON.stringify(
            {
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
