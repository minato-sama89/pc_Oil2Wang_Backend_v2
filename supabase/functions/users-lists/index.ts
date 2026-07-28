// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { KioskListData, TransactionListData } from "./model.ts";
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

    const supabaseUsersLists = createClient(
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

    const { data: authData, error: authError } = await supabaseUsersLists.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseUsersLists.from("accounts")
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
        if (req.method === "GET")
        {
            const url = new URL(req.url);
            const req_id = parseInt(url.pathname.split("/")[2]);
            const search_criteria = url.searchParams.get("appid");
            const skip = parseInt(url.searchParams.get("skip") ?? "0");
            const limit = parseInt(url.searchParams.get("limit") ?? "0");

            if (req_id === 0)
            {
                const { data: kioskData, error: kioskError } = await supabaseUsersLists.from("kiosks")
                                                                                       .select("kiosk_id, \
                                                                                                address, \
                                                                                                price_rate, \
                                                                                                is_available")
                                                                                       .range(skip, limit);

                if (kioskError || !kioskData)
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
                    const response: KioskListData [] = kioskData?.map((el) =>
                    ({
                        kiosk_id: el.kiosk_id,
                        kiosk_address: el.address,
                        price_rate: el.price_rate,
                        availability: el.is_available
                    })) ?? [];

                    return new Response(JSON.stringify(response),
                    {
                        status: 200,
                        headers: corsHeaders
                    });
                }
            }
            else if (req_id === 1)
            {
                const { data: accountData, error: accountError } = await supabaseUsersLists.from("accounts")
                                                                                           .select("acc_id")
                                                                                           .match(
                                                                                           {
                                                                                               legacy_id: search_criteria,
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
                        status: 404,
                        headers: corsHeaders
                    });
                }

                const { data: transactionData, error: transactionError } = await supabaseUsersLists.from("transactions")
                                                                                                   .select("kiosk_id, \
                                                                                                            created_at, \
                                                                                                            oil_weight, \
                                                                                                            price")
                                                                                                   .eq("user_id", accountData.acc_id)
                                                                                                   .range(skip, limit);

                if (transactionError || !transactionData)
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
                    const response: TransactionListData [] = transactionData?.map((el) =>
                    ({
                        kiosk_id: el.kiosk_id,
                        timestamp: el.created_at,
                        oil_weight: el.oil_weight,
                        price: el.price
                    })) ?? [];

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
                    message: "Path not found" 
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
