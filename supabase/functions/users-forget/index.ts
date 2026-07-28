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

    const supabaseUsersForget = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const url = new URL(req.url);
            const { username, email, password } = await req.json();

            if (url.pathname.split("/")[1] === "change-password")
            {
                const { data: forgetData, error: forgetError } = await supabaseUsersForget.auth.updateUser(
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
                        status: 404,
                        headers: corsHeaders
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
                        status: 422,
                        headers: corsHeaders
                    });
                }
                else
                {
                    return new Response(JSON.stringify(
                    {
                        status: "OK",
                        data: forgetData
                    }),
                    {
                        status: 200,
                        headers: corsHeaders
                    });
                }
            }
            else
            {
                const { data: accountData, error: accountError } = await supabaseUsersForget.from("accounts")
                                                                                            .select("email")
                                                                                            .match(
                                                                                            {
                                                                                                username: username,
                                                                                                role: "user"
                                                                                            })
                                                                                            .single();

                if (accountError || !accountData)
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "User not found"
                    }),
                    {
                        status: 404,
                        headers: corsHeaders
                    });
                }

                if (email === accountData.email)
                {
                    const { data: _forgetData, error: forgetError } = await supabaseUsersForget.auth.resetPasswordForEmail(email,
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
                            status: 429,
                            headers: corsHeaders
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
                            status: 400,
                            headers: corsHeaders
                        });
                    }
                    else
                    {
                        return new Response(JSON.stringify(
                        {
                            status: "OK"
                        }),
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
                        message: "User not found"
                    }),
                    {
                        status: 404,
                        headers: corsHeaders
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
