// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { AdminUserData } from "./model.ts";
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

    const supabaseAdminUsers = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminUsers.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminUsers.from("accounts")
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

    if (authData2?.role !== "admin")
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
            const search_criteria = url.searchParams.get("user_id") ?? "";
            const search_string = url.searchParams.get("search_string") ?? "";

            if (!search_string && !search_criteria)
            {
                const { data: accountData, error: accountError } = await supabaseAdminUsers.from("accounts")
                                                                                           .select("legacy_id, \
                                                                                                    username, \
                                                                                                    full_name, \
                                                                                                    email, \
                                                                                                    address, \
                                                                                                    phone_number, \
                                                                                                    accumulated_weight, \
                                                                                                    accumulated_credit, \
                                                                                                    transaction_freq, \
                                                                                                    failure_freq")
                                                                                           .eq("role", "user")
                                                                                           .order("created_at",
                                                                                           {
                                                                                               ascending: false 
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
                    const response: AdminUserData[] = [];

                    for (let index = 0; index <= accountData.length - 1; index++)
                    {
                        response.push(
                        {
                            user_id: accountData[index]?.legacy_id,
                            username: accountData[index]?.username,
                            fullname: accountData[index]?.full_name,
                            email: accountData[index]?.email,
                            address: accountData[index]?.address,
                            phone_number: accountData[index]?.phone_number,
                            accumulated_weight: accountData[index]?.accumulated_weight,
                            accumulated_credit: accountData[index]?.accumulated_credit,
                            transaction_freq: accountData[index]?.transaction_freq,
                            failure_freq: accountData[index]?.failure_freq
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (search_string && !search_criteria)
            {
                const { data: accountData, error: accountError } = await supabaseAdminUsers.from("accounts")
                                                                                           .select("legacy_id, \
                                                                                                    username, \
                                                                                                    full_name, \
                                                                                                    email, \
                                                                                                    address, \
                                                                                                    phone_number, \
                                                                                                    accumulated_weight, \
                                                                                                    accumulated_credit, \
                                                                                                    transaction_freq, \
                                                                                                    failure_freq")
                                                                                           .eq("role", "user")
                                                                                           .or("username.ilike.%" + search_string + "%" +
                                                                                               ",full_name.ilike.%" + search_string + "%" +
                                                                                               ",legacy_id.ilike.%" + search_string)
                                                                                           .order("created_at",
                                                                                           {
                                                                                               ascending: false 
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
                    const response: AdminUserData[] = [];

                    for (let index = 0; index <= accountData.length - 1; index++)
                    {
                        response.push(
                        {
                            user_id: accountData[index]?.legacy_id,
                            username: accountData[index]?.username,
                            fullname: accountData[index]?.full_name,
                            email: accountData[index]?.email,
                            address: accountData[index]?.address,
                            phone_number: accountData[index]?.phone_number,
                            accumulated_weight: accountData[index]?.accumulated_weight,
                            accumulated_credit: accountData[index]?.accumulated_credit,
                            transaction_freq: accountData[index]?.transaction_freq,
                            failure_freq: accountData[index]?.failure_freq
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (!search_string && search_criteria)
            {
                const { data: accountData, error: accountError } = await supabaseAdminUsers.from("accounts")
                                                                                           .select("legacy_id, \
                                                                                                    username")
                                                                                           .match(
                                                                                           {
                                                                                               username: search_criteria,
                                                                                               role: "user"
                                                                                           })
                                                                                           .single();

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
                    return new Response(JSON.stringify(
                    {
                        legacy_id: accountData?.legacy_id,
                        username: accountData?.username
                    }),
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
