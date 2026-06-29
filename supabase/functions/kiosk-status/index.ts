// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { notifyKioskAvailability } from "./telegram.ts";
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

    const kioskHeader = req.headers.get("X-Kiosk-Token");
    const userHeader = req.headers.get("X-User-Token");

    if (!kioskHeader || !userHeader)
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

    const supabaseKiosksStatus = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { kiosk_id, availability, oil_weight } = await req.json();

            const { data: _kioskData, error: kioskError } = await supabaseKiosksStatus.from("kiosks")
                                                                                     .update(
                                                                                     {
                                                                                         is_available: availability
                                                                                     })
                                                                                     .eq("kiosk_id", kiosk_id);

            if (kioskError)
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

            if (!kioskError && availability === false)
            {
                const response = await notifyKioskAvailability(kiosk_id,
                                                               availability);

                if (response)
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
                else
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Error in sending message to Telegram"
                    }),
                    {
                        status: 500,
                        headers: corsHeaders
                    });
                }
            }
            else if (!kioskError && availability === true)
            {
                const { data: kioskData2, error: kioskError } = await supabaseKiosksStatus.from("kiosks")
                                                                                          .select("price_rate")
                                                                                          .eq("kiosk_id", kiosk_id)
                                                                                          .single();

                if (kioskError || !kioskData2)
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
                    const response = await notifyKioskAvailability(kiosk_id,
                                                                   availability,
                                                                   Number(oil_weight.toFixed(4)),
                                                                   Number((kioskData2?.price_rate * Number(oil_weight.toFixed(4))).toFixed(2)));

                    if (response)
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
                    else
                    {
                        return new Response(JSON.stringify(
                        {
                            status: "Error",
                            message: "Error in sending message to Telegram"
                        }),
                        {
                            status: 500,
                            headers: corsHeaders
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
