// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";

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

    const { user_id, kiosk_id, oil_weight } = await req.json();

    const supabaseScale = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { data: accountData, error: accountError } = await supabaseScale.from("accounts")
                                                                                  .select("acc_id")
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
                    status: 404
                });
            }

            const { data: kioskData, error: kioskError } = await supabaseScale.from("kiosks")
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
                    status: 404
                });
            }

            const updatedSensorData =
            {
                ...kioskData.sensor_data,
                weight_scale: parseFloat(oil_weight)
            };

            const { data: kioskData2, error: kioskError2 } = await supabaseScale.from("kiosks")
                                                                                .update(
                                                                                 {
                                                                                     "sensor_data": updatedSensorData,
                                                                                     "pair_id": accountData.acc_id
                                                                                 })
                                                                                .eq("kiosk_id", kiosk_id)
                                                                                .single();

            if (kioskError2 || !kioskData2)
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
                    "status": "OK"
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
