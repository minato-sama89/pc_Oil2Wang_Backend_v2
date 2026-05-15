// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { KioskListData, TransactionListData } from "./model.ts";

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
    const req_id = parseInt(url.pathname.split("/")[4]);
    const user_id = url.searchParams.get("appid");
    const skip = parseInt(url.searchParams.get("skip") ?? "0");
    const limit = parseInt(url.searchParams.get("limit") ?? "0");

    const supabaseLists = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            if (req_id === 0)
            {
                const { data: kioskData, error: kioskError } = await supabaseLists.from("kiosks")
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
                        status: 404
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
                        status: 200
                    });
                }
            }
            else if (req_id === 1)
            {
                const { data: transactionData, error: transactionError } = await supabaseLists.from("transactions")
                                                                                              .select("kiosk_id, \
                                                                                                       created_at, \
                                                                                                       oil_weight, \
                                                                                                       price")
                                                                                              .eq("acc_id", user_id)
                                                                                              .range(skip, limit);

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
                    const response: TransactionListData [] = transactionData?.map((el) =>
                    ({
                        kiosk_id: el.kiosk_id,
                        timestamp: el.created_at,
                        oil_weight: el.oil_weight,
                        price: el.price
                    })) ?? [];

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
                    message: "Path not found" 
                }),
                {
                    status: 400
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
