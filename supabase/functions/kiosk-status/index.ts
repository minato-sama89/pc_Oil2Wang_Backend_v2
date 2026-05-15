// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { notifyKioskAvailability } from "./telegram.ts";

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

    const { kiosk_id, availability, oil_weight } = await req.json();

    const supabaseBasic = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            const { data: kioskData, error: kioskError } = await supabaseBasic.from("kiosks")
                                                                              .update({"is_available": availability})
                                                                              .eq("kiosk_id", kiosk_id)
                                                                              .single();

            if (kioskError || kioskData === null)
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

            if (kioskData && availability === false)
            {
                const response = await notifyKioskAvailability(kiosk_id, availability);

                if (response)
                {
                    return new Response(JSON.stringify(
                    {
                        "status": "OK"
                    }),
                    {
                        status: 200
                    });
                }
                else
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Error in sending message to Telegram"
                    }),
                    {
                        status: 500
                    });
                }
            }
            else if (kioskData && availability === true)
            {
                const { data: kioskData, error: kioskError } = await supabaseBasic.from("kiosks")
                                                                                  .select("price_rate")
                                                                                  .eq("kiosk_id", kiosk_id)
                                                                                  .single()

                if (kioskError || kioskData === null)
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
                    const price = kioskData?.price_rate * oil_weight;
                    const response = await notifyKioskAvailability(kiosk_id, availability, oil_weight, price);

                    if (response)
                    {
                        return new Response(JSON.stringify(
				        {
					        "status": "OK"
				        }),
                        {
                            status: 200
                        });
                    }
                    else
                    {
                        return new Response(JSON.stringify(
                        {
                            status: "Error",
                            message: "Error in sending message to Telegram"
                        }),
                        {
                            status: 500
                        });
                    }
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
