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

    const authHeader = req.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer "))
    {
        return new Response(JSON.stringify(
        {
            status: "Error",
            message: "Missing or invalid authorization header"
        }),
        {
            status: 401,
            headers: corsHeaders
        });
    }

    const supabaseUsersDelete = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        {
            global:
            {
                headers:
                {
                    Authorization: authHeader
                }
            }
        }
    );

    const { data: authData, error: authError } = await supabaseUsersDelete.auth.getUser(authHeader.split(" ")[1]);

    if (authError || !authData)
    {
        return new Response(JSON.stringify(
        {
            status: "Error",
            message: "Invalid or expired token"
        }),
        {
            status: 401,
            headers: corsHeaders
        });
    }

    const { data: authData2, error: authError2 } = await supabaseUsersDelete.from("accounts")
                                                                            .select("role")
                                                                            .eq("acc_id", authData.user.id)
                                                                            .single();

    if (authError2 || !authData2)
    {
        return new Response(JSON.stringify(
        {
            status: "Error",
            message: "Account not found"
        }),
        {
            status: 403,
            headers: corsHeaders
        });
    }

    if (authData2?.role !== "user")
    {
        return new Response(JSON.stringify(
        {
            status: "Error",
            message: "Access forbidden"
        }),
        {
            status: 403,
            headers: corsHeaders
        });
    }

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

            const { data: accountData, error: accountError } = await supabaseUsersDelete.from("accounts")
                                                                                        .select("acc_id, email")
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

            const { data: _deleteData, error: deleteError } = await supabaseUsersDelete.auth.signInWithPassword(
            {
                email: accountData.email,
                password: password
            });

            if (deleteError?.code === "invalid_credentials" || deleteError?.code === "email_not_confirmed")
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
                const supabaseSystemDelete = createClient(
                    Deno.env.get("SUPABASE_URL") ?? "",
                    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
                );

                const { data: deleteData, error: deleteError } = await supabaseSystemDelete.auth.admin.deleteUser(accountData.acc_id);

                if (deleteError || !deleteData)
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Invalid user account" 
                    }),
                    {
                        status: 401,
                        headers: corsHeaders
                    });
                }
                else
                {
                    return new Response(JSON.stringify(
                    {
                        status: "OK",
                        data: deleteData
                    }),
                    {
                        status: 200,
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
                message: error.message,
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
                message: "Unknown Error",
            }),
            {
                status: 500,
                headers: corsHeaders
            });
        }
    }
});
