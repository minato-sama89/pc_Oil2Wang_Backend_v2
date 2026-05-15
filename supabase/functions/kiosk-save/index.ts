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

    const { user_id, kiosk_id, oil_weight, status_code } = await req.json();

    const supabaseSave = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { data: kioskData, error: kioskError } = await supabaseSave.from("kiosks")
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
                    status: 404
                });
            }

            const { data: accountData, error: accountError } = await supabaseSave.from("accounts")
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
                    status: 404
                });
            }

            const price = oil_weight * kioskData.price_rate;
            const { data: transactionData, error: transactionError } = await supabaseSave.from("kiosks")
                                                                                         .insert(
                                                                                          {
                                                                                              "user_id": accountData.acc_id,
                                                                                              "kiosk_id": kiosk_id,
                                                                                              "oil_weight": oil_weight,
                                                                                              "price": price.toFixed(2),
                                                                                              "status_code": status_code
                                                                                          });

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

            if (status_code === 0)
            {
                const { data: accountData2, error: accountError2 } = await supabaseSave.from("accounts")
                                                                                       .update(
                                                                                       {
                                                                                           "accumlated_weight": accountData.accumulated_weight + oil_weight,
                                                                                           "accumulated_credit": accountData.accumulated_credit + price,
                                                                                           "transaction_freq": accountData.transaction_freq + 1
                                                                                       })
                                                                                       .eq("legacy_id", user_id)
                                                                                       .single();

                if (accountError2 || !accountData2)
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

                const { data: kioskData2, error: kioskError2 } = await supabaseSave.from("kiosks")
                                                                                   .update(
                                                                                   {
                                                                                       "accumlated_weight": kioskData.accumulated_weight + oil_weight,
                                                                                       "accumulated_credit": kioskData.accumulated_credit + price,
                                                                                       "transaction_freq": kioskData.transaction_freq + 1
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
                const { data: accountData2, error: accountError2 } = await supabaseSave.from("accounts")
                                                                                       .update(
                                                                                       {
                                                                                           "failure_freq": accountData.failure_freq + 1
                                                                                       })
                                                                                       .eq("legacy_id", user_id)
                                                                                       .single();

                if (accountError2 || !accountData2)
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

                const { data: kioskData2, error: kioskError2 } = await supabaseSave.from("kiosks")
                                                                                   .update(
                                                                                   {
                                                                                       "failure_freq": kioskData.failure_freq + 1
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
