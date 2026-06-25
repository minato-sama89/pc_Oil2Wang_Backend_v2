// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { SensorData } from "./model.ts";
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

    const supabaseKiosksGPIO = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            const url = new URL(req.url);
            const kiosk_id = url.searchParams.get("kioskid");
            const weight_scale = url.searchParams.get("weight_scale");
            const density_sensor = url.searchParams.get("density_sensor");
            const level_sensor = url.searchParams.get("level_sensor");

            const gmt_time = new Date();
            const timestamp = gmt_time.getTime() + (8 * 60 * 60 * 1000);

            const { data: kioskData, error: kioskError } = await supabaseKiosksGPIO.from("kiosks")
                                                                                   .select("pair_id, sensor_data")
                                                                                   .eq("kiosk_id", kiosk_id)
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

            const { data: kioskData2, error: kioskError2 } = await supabaseKiosksGPIO.from("kiosks")
                                                                                     .update(
                                                                                     {
                                                                                         ...kioskData.sensor_data,
                                                                                         weight_scale: parseFloat(weight_scale ?? "0.0"),
                                                                                         density_sensor: parseFloat(density_sensor ?? "0.0"),
                                                                                         level_sensor: parseFloat(level_sensor ?? "0.0"),
                                                                                         ping_time: timestamp
                                                                                     })
                                                                                     .eq("kiosk_id", kiosk_id);

            if (kioskError2 || !kioskData2)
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
                const response: SensorData = 
                {
                    pair_id: kioskData.pair_id,
                    weight_scale: Number(weight_scale ?? "0.0"),
                    density_sensor: Number(density_sensor ?? "0.0"),
                    level_sensor: Number(level_sensor ?? "0.0")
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
