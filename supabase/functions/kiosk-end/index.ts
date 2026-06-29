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

    const supabaseKiosksEnd = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { user_id, kiosk_id } = await req.json();

            const { data: accountData, error: accountError } = await supabaseKiosksEnd.from("accounts")
                                                                                      .select("acc_id, \
                                                                                               accumulated_weight, \
                                                                                               accumulated_credit, \
                                                                                               transaction_freq, \
                                                                                               failure_freq")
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

            const { data: kioskData, error: kioskError } = await supabaseKiosksEnd.from("kiosks")
                                                                                  .select("sensor_data")
                                                                                  .eq("pair_id", accountData.acc_id)
                                                                                  .single();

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

            const { data: _kioskData2, error: kioskError2 } = await supabaseKiosksEnd.from("kiosks")
                                                                                     .update(
                                                                                     {
                                                                                         sensor_data:
                                                                                         {
                                                                                             ...kioskData.sensor_data,
                                                                                             weight_scale: 0.0
                                                                                         },
                                                                                         pair_id: null
                                                                                     })
                                                                                     .eq("kiosk_id", kiosk_id);

            if (kioskError2)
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
