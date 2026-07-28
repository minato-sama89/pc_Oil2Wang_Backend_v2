// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { SyncData, SyncDataEnd } from "./model.ts";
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

    const supabaseUsersSync = createClient(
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

    const { data: authData, error: authError } = await supabaseUsersSync.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseUsersSync.from("accounts")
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
            const req_id = parseInt(url.searchParams.get("id") ?? "0");
            const user_id = url.searchParams.get("appid") ?? "";

            const { data: accountData, error: accountError } = await supabaseUsersSync.from("accounts")
                                                                                      .select("legacy_id, acc_id")
                                                                                      .eq("legacy_id", user_id)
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

            const { data: kioskData, error: kioskError } = await supabaseUsersSync.from("kiosks")
                                                                                  .select("kiosk_id, \
                                                                                           pair_id, \
                                                                                           weight_scale:sensor_data->>weight_scale")
                                                                                  .eq("pair_id", accountData.acc_id)
                                                                                  .single();

            if (kioskError || !kioskData)
            {
                if (req_id === 0)
                {
                    const response =
                    {
                        user_id: user_id
                    };

                    return new Response(JSON.stringify(response),
                    {
                        status: 200,
                        headers: corsHeaders
                    });
                }
                else if (req_id === 1)
                {
                    const { data: transactionData, error: transactionError } = await supabaseUsersSync.from("transactions")
                                                                                                      .select("kiosk_id, \
                                                                                                               created_at, \
                                                                                                               oil_weight, \
                                                                                                               price, \
                                                                                                               status_code")
                                                                                                      .eq("user_id", accountData.acc_id)
                                                                                                      .order("created_at", { ascending: false })
                                                                                                      .limit(1);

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
                        const response: SyncDataEnd =
                        {
                            user_id: user_id,
                            kiosk_id: transactionData[0]?.kiosk_id,
                            oil_weight: transactionData[0]?.oil_weight,
                            price: transactionData[0]?.price,
                            failure: transactionData[0]?.status_code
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
                        message: "Wrong parameter values given"
                    }),
                    {
                        status: 422,
                        headers: corsHeaders
                    });
                }
            }
            else
            {
                 const response: SyncData =
                {
                    user_id: user_id,
                    kiosk_id: kioskData.kiosk_id,
                    oil_weight: parseFloat(kioskData.weight_scale)
                }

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