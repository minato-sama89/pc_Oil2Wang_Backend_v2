// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { notifyKioskTransaction } from "./telegram.ts";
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

    const supabaseKiosksSave = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { user_id, kiosk_id, oil_weight, status_code } = await req.json();

            const { data: accountData, error: accountError } = await supabaseKiosksSave.from("accounts")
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

            const { data: kioskData, error: kioskError } = await supabaseKiosksSave.from("kiosks")
                                                                                   .select("price_rate, \
                                                                                            accumulated_weight, \
                                                                                            accumulated_credit, \
                                                                                            transaction_freq, \
                                                                                            failure_freq")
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

            const { data: _transactionData, error: transactionError } = await supabaseKiosksSave.from("transactions")
                                                                                                .insert(
                                                                                                {
                                                                                                    user_id: accountData.acc_id,
                                                                                                    kiosk_id: kiosk_id,
                                                                                                    oil_weight: Number(oil_weight.toFixed(4)),
                                                                                                    price: Number((Number(oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                                                                    status_code: status_code
                                                                                                });

            if (transactionError)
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

            if (status_code === 0)
            {
                const { data: _accountData2, error: accountError2 } = await supabaseKiosksSave.from("accounts")
                                                                                              .update(
                                                                                              {
                                                                                                  accumulated_weight: accountData.accumulated_weight + oil_weight,
                                                                                                  accumulated_credit: accountData.accumulated_credit + Number((Number(oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                                                                  transaction_freq: accountData.transaction_freq + 1
                                                                                              })
                                                                                              .eq("legacy_id", user_id);

                if (accountError2)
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

                const { data: _kioskData2, error: kioskError2 } = await supabaseKiosksSave.from("kiosks")
                                                                                          .update(
                                                                                          {
                                                                                              accumulated_weight: kioskData.accumulated_weight + oil_weight,
                                                                                              accumulated_credit: kioskData.accumulated_credit + Number((Number(oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                                                              transaction_freq: kioskData.transaction_freq + 1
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
                    await notifyKioskTransaction(kiosk_id,
                                                 user_id,
                                                 Number(oil_weight.toFixed(4)),
                                                 Number((Number(oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                 status_code);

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
                const { data: _accountData2, error: accountError2 } = await supabaseKiosksSave.from("accounts")
                                                                                              .update(
                                                                                              {
                                                                                                  failure_freq: accountData.failure_freq + 1
                                                                                              })
                                                                                              .eq("legacy_id", user_id);

                if (accountError2)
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

                const { data: _kioskData2, error: kioskError2 } = await supabaseKiosksSave.from("kiosks")
                                                                                          .update(
                                                                                          {
                                                                                              failure_freq: kioskData.failure_freq + 1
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

                const response = await notifyKioskTransaction(kiosk_id,
                                                              user_id,
                                                              Number(oil_weight.toFixed(4)),
                                                              Number((Number(oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                              status_code);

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
