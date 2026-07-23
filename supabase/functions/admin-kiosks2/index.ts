// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import axios from "axios";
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

    const supabaseAdminKiosks2 = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminKiosks2.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminKiosks2.from("accounts")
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
        if (req.method === "POST")
        {
            const url = new URL(req.url);
            const req_id = parseInt(url.pathname.split("/")[2]);
            const { kiosk_id, owner_id, kiosk_address, price_rate, price_min, price_max, availability } = await req.json(); 

            if (req_id === 0 && authData2?.role === "admin")
            {
                const { data: accountData, error: accountError } = await supabaseAdminKiosks2.from("accounts")
                                                                                             .select("acc_id")
                                                                                             .eq("legacy_id", owner_id)
                                                                                             .single();

                if (accountError || !authData2)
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

                const { data: _kioskData, error: kioskError } = await supabaseAdminKiosks2.from("kiosks")
                                                                                          .insert(
                                                                                          {
                                                                                              kiosk_id: kiosk_id,
                                                                                              owner_id: accountData.acc_id,
                                                                                              address: kiosk_address
                                                                                          });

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
            else if (req_id === 1)
            {
                let query = {};

                if (authData2?.role === "admin")
                {
                    query =
                    {
                        address: kiosk_address,
                        price_rate: parseFloat(price_rate).toFixed(2),
                        price_min: parseFloat(price_min).toFixed(2),
                        price_max: parseFloat(price_max).toFixed(2),
                        is_available: availability
                    };
                }
                else
                {
                    query =
                    {
                        address: kiosk_address,
                        price_rate: parseFloat(price_rate.toFixed(2)),
                        is_available: availability
                    };
                }

                const { data: _kioskData, error: kioskError } = await supabaseAdminKiosks2.from("kiosks")
                                                                                         .update(query)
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
            else if (req_id === 2 && authData2?.role === "admin")
            {
                const url = "http://" + kiosk_id.toLowerCase() + ":" + Deno.env.get("AGENT_PORT")?.toString() + "/service/restart";
                const status = await axios.post(url, {}, { timeout: 5000 });

                if (!status)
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
            else if (req_id === 3)
            {
                const { data: _kioskData, error: kioskError } = await supabaseAdminKiosks2.from("kiosks")
                                                                                         .delete()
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
