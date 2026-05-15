// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { SyncData, SyncDataEnd } from "./model.ts";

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
    const req_id = parseInt(url.searchParams.get("id") ?? "0");
    const user_id = parseInt(url.searchParams.get("appid") ?? "0");

    const supabaseSync = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            const { data: kioskData, error: kioskError } = await supabaseSync.from("kiosks")
                                                                             .select("kiosk_id, pair_id, sensor_data")
                                                                             .eq("pair_id", user_id)
                                                                             .single()

            if (kioskError || !kioskData)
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
            
            if ((kioskData !== null) && (kioskData.pair_id.length !== 0))
            {
                const response: SyncData =
                {
                    user_id: user_id,
                    kiosk_id: kioskData.kiosk_id,
                    oil_weight: kioskData.sensor_data["oil_weight"]
                }

                return new Response(JSON.stringify(response),
                {
                    status: 200
                });
            }
            else if ((kioskData === null) || (kioskData.pair_id.length === 0))
            {
                if (req_id === 0)
                {
                    const response =
                    {
                        user_id: user_id
                    };

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
                else if (req_id === 1)
                {
                    const { data: transactionData, error: transactionError } = await supabaseSync.from("transactions")
                                                                                                 .select("kiosk_id, \
                                                                                                          created_at, \
                                                                                                          oil_weight, \
                                                                                                          price, \
                                                                                                          status_code")
                                                                                                 .eq("acc_id", user_id)
                                                                                                 .order("created_at", { ascending: false })
                                                                                                 .single();

                    if (transactionError || !transactionData)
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
                        const response: SyncDataEnd =
                        {
                            user_id: user_id,
                            kiosk_id: transactionData?.kiosk_id,
                            oil_weight: transactionData?.oil_weight,
                            price: transactionData?.price,
                            failure: transactionData?.status_code
                        };

                        return new Response(JSON.stringify(response),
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
                        message: "Wrong parameter values given"
                    }),
                    {
                        status: 422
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
                    status: 422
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