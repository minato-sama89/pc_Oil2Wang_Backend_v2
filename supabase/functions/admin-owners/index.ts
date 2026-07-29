// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { AdminOwnerData } from "./model.ts";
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

    const supabaseAdminOwners = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminOwners.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminOwners.from("accounts")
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

    if (authData2?.role !== "admin" && authData2?.role !== "owner")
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
        if (req.method === "GET")
        {
            const url = new URL(req.url);
            const skip = url.searchParams.get("skip") ?? "0";
            const limit = url.searchParams.get("limit") ?? "0";
            const owner_username = url.searchParams.get("owner") ?? "";

            if (owner_username.length === 0 && authData2?.role === "admin")
            {
                const { data: accountData, error: accountError } = await supabaseAdminOwners.from("accounts")
                                                                                            .select("username, \
                                                                                                     legacy_id, \
                                                                                                     full_name, \
                                                                                                     address")
                                                                                            .eq("role", "owner")
                                                                                            .order("legacy_id",
                                                                                            {
                                                                                                ascending: true 
                                                                                            })
                                                                                            .range(parseInt(skip),
                                                                                                   parseInt(limit));

                if (accountError || !accountData)
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Data not found"
                    }),
                    {
                        status: 404
                    });
                }
                else
                {
                    const response: AdminOwnerData [] = [];

                    for (let index = 0; index <= accountData.length - 1; index++)
                    {
                        response.push(
                        {
                            owner_username: accountData[index]?.username,
                            owner_id: accountData[index]?.legacy_id,
                            owner_fullname: accountData[index]?.full_name,
                            owner_address: accountData[index]?.address
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (owner_username.length !== 0 && authData2?.role === "owner")
            {
                const { data: accountData, error: accountError } = await supabaseAdminOwners.from("accounts")
                                                                                            .select("username, \
                                                                                                     legacy_id, \
                                                                                                     full_name, \
                                                                                                     address")
                                                                                            .eq("username", owner_username)
                                                                                            .single();


                if (accountError || !accountData)
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Data not found"
                    }),
                    {
                        status: 404,
                        headers: corsHeaders
                    });
                }
                else
                {
                    const response: AdminOwnerData =
                    {
                        owner_username: accountData.username,
                        owner_id: accountData.legacy_id,
                        owner_fullname: accountData.full_name,
                        owner_address: accountData.address
                    };

                    return new Response(JSON.stringify(response),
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
                    message: "Variables not found"
                }),
                {
                    status: 400,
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
