// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { AdminKioskData } from "./model.ts";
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

    const supabaseAdminKiosks = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminKiosks.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminKiosks.from("accounts")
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

    if (authData2?.role !== "admin" && authData2?.role !== "owner")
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
            const owner_username = url.searchParams.get("owner") ?? "";

            if (owner_username.length === 0 && authData2?.role === "admin")
            {
                const { data: kioskData, error: kioskError } = await supabaseAdminKiosks.from("kiosks")
                                                                                        .select("kiosk_id, \
                                                                                                 owner_id, \
                                                                                                 address, \
                                                                                                 accumulated_weight, \
                                                                                                 accumulated_credit, \
                                                                                                 transaction_freq, \
                                                                                                 failure_freq, \
                                                                                                 weight_scale:sensor_data->>weight_scale, \
                                                                                                 density_sensor:sensor_data->>density_sensor, \
                                                                                                 level_sensor:sensor_data->>level_sensor, \
                                                                                                 price_rate, \
                                                                                                 price_min, \
                                                                                                 price_max, \
                                                                                                 is_available, \
                                                                                                 last_ping")
                                                                                        .order("kiosk_id",
                                                                                        {
                                                                                            ascending: true 
                                                                                        })
                                                                                        .range(parseInt(skip),
                                                                                               parseInt(limit));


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
                    const response: AdminKioskData[] = [];

                    for (let index = 0; index <= kioskData.length - 1; index++)
                    {
                        response.push(
                        {
                            kiosk_id: kioskData[index]?.kiosk_id,
                            owner_id: kioskData[index]?.owner_id,
                            kiosk_address: kioskData[index]?.address,
                            accumulated_weight: kioskData[index]?.accumulated_weight,
                            accumulated_credit: kioskData[index]?.accumulated_credit,
                            transaction_freq: kioskData[index]?.transaction_freq,
                            failure_freq: kioskData[index]?.failure_freq,
                            sensors: 
                            {
                                weight_scale: parseFloat(kioskData[index]?.weight_scale),
                                density_sensor: parseFloat(kioskData[index]?.density_sensor),
                                level_sensor: parseFloat(kioskData[index]?.level_sensor),
                                ping_time: kioskData[index]?.last_ping
                            },
                            price_data:
                            {
                                price_rate: kioskData[index]?.price_rate,
                                price_min: kioskData[index]?.price_min,
                                price_max: kioskData[index]?.price_max
                            },
                            availability: kioskData[index]?.is_available
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (owner_username.length !== 0 && authData2?.role === "owner")
            {
                const { data: accountData, error: accountError } = await supabaseAdminKiosks.from("accounts")
                                                                                            .select("acc_id")
                                                                                            .match(
                                                                                            {
                                                                                                username: owner_username,
                                                                                                role: "owner"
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

                const { data: kioskData, error: kioskError } = await supabaseAdminKiosks.from("kiosks")
                                                                                        .select("kiosk_id, \
                                                                                                 owner_id, \
                                                                                                 address, \
                                                                                                 accumulated_weight, \
                                                                                                 accumulated_credit, \
                                                                                                 transaction_freq, \
                                                                                                 failure_freq, \
                                                                                                 weight_scale:sensor_data->>weight_scale, \
                                                                                                 density_sensor:sensor_data->>density_sensor, \
                                                                                                 level_sensor:sensor_data->>level_sensor, \
                                                                                                 price_rate, \
                                                                                                 price_min, \
                                                                                                 price_max, \
                                                                                                 is_available, \
                                                                                                 last_ping")
                                                                                        .eq("owner_id", accountData.acc_id)
                                                                                        .order("kiosk_id",
                                                                                        {
                                                                                            ascending: true 
                                                                                        })
                                                                                        .range(parseInt(skip),
                                                                                            parseInt(limit));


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
                    const response: AdminKioskData[] = [];

                    for (let index = 0; index <= kioskData.length - 1; index++)
                    {
                        response.push(
                        {
                            kiosk_id: kioskData[index]?.kiosk_id,
                            owner_id: kioskData[index]?.owner_id,
                            kiosk_address: kioskData[index]?.address,
                            accumulated_weight: kioskData[index]?.accumulated_weight,
                            accumulated_credit: kioskData[index]?.accumulated_credit,
                            transaction_freq: kioskData[index]?.transaction_freq,
                            failure_freq: kioskData[index]?.failure_freq,
                            sensors: 
                            {
                                weight_scale: parseFloat(kioskData[index]?.weight_scale),
                                density_sensor: parseFloat(kioskData[index]?.density_sensor),
                                level_sensor: parseFloat(kioskData[index]?.level_sensor),
                                ping_time: kioskData[index]?.last_ping
                            },
                            price_data:
                            {
                                price_rate: kioskData[index]?.price_rate,
                                price_min: kioskData[index]?.price_min,
                                price_max: kioskData[index]?.price_max
                            },
                            availability: kioskData[index]?.is_available
                        });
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
