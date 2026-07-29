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

    const supabaseAdminFailures2 = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminFailures2.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminFailures2.from("accounts")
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

    if (authData2?.role !== "admin")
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
            const { user_id, timestamp } = await req.json();

            if (req_id === 0)
            {
                const { data: accountData, error: accountError } = await supabaseAdminFailures2.from("accounts")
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

                const { data: transactionData, error: transactionError } = await supabaseAdminFailures2.from("transactions")
                                                                                                       .select("user_id, \
                                                                                                                kiosk_id, \
                                                                                                                oil_weight, \
                                                                                                                price")
                                                                                                       .match(
                                                                                                       {
                                                                                                           user_id: accountData.acc_id,
                                                                                                           created_at: timestamp
                                                                                                       })
                                                                                                       .single();

                if (transactionError || !transactionData)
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

                const { data: kioskData, error: kioskError } = await supabaseAdminFailures2.from("kiosks")
                                                                                           .select("price_rate, \
                                                                                                    accumulated_weight, \
                                                                                                    accumulated_credit, \
                                                                                                    transaction_freq, \
                                                                                                    failure_freq")
                                                                                           .eq("kiosk_id", transactionData.kiosk_id)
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

                const { data: _transactionData2, error: transactionError2 } = await supabaseAdminFailures2.from("transactions")
                                                                                                          .update(
                                                                                                          {
                                                                                                              status_code: 0
                                                                                                          })
                                                                                                          .match(
                                                                                                          {
                                                                                                              "user_id": accountData.acc_id,
                                                                                                              "created_at": timestamp 
                                                                                                          });

                if (transactionError2)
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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminFailures2.from("accounts")
                                                                                                  .update(
                                                                                                  {
                                                                                                      accumulated_weight: accountData.accumulated_weight + Number(transactionData.oil_weight.toFixed(4)),
                                                                                                      accumulated_credit: accountData.accumulated_credit + Number((Number(transactionData.oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                                                                      transaction_freq: accountData.transaction_freq + 1,
                                                                                                      failure_freq: accountData.failure_freq - 1
                                                                                                  })
                                                                                                  .eq("acc_id", accountData.acc_id);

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

                const { data: _kioskData2, error: kioskError2 } = await supabaseAdminFailures2.from("kiosks")
                                                                                              .update(
                                                                                              {
                                                                                                  accumulated_weight: kioskData.accumulated_weight + Number(transactionData.oil_weight.toFixed(4)),
                                                                                                  accumulated_credit: kioskData.accumulated_credit + Number((Number(transactionData.oil_weight.toFixed(4)) * kioskData.price_rate).toFixed(2)),
                                                                                                  transaction_freq: kioskData.transaction_freq + 1,
                                                                                                  failure_freq: kioskData.failure_freq - 1
                                                                                              })
                                                                                              .eq("kiosk_id", transactionData.kiosk_id);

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
            else if (req_id === 1)
            {
                const { data: accountData, error: accountError } = await supabaseAdminFailures2.from("accounts")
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

                const { data: transactionData, error: transactionError } = await supabaseAdminFailures2.from("transactions")
                                                                                                       .select("user_id, \
                                                                                                                kiosk_id, \
                                                                                                                oil_weight, \
                                                                                                                price")
                                                                                                       .match(
                                                                                                       {
                                                                                                           user_id: accountData.acc_id,
                                                                                                           created_at: timestamp
                                                                                                       })
                                                                                                       .single();

                if (transactionError || !transactionData)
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

                const { data: kioskData, error: kioskError } = await supabaseAdminFailures2.from("kiosks")
                                                                                           .select("price_rate, \
                                                                                                    accumulated_weight, \
                                                                                                    accumulated_credit, \
                                                                                                    transaction_freq, \
                                                                                                    failure_freq")
                                                                                           .eq("kiosk_id", transactionData.kiosk_id)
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

                const datetime_ms = Date.parse(timestamp);
                const { data: _transactionData2, error: transactionError2 } = await supabaseAdminFailures2.from("transactions")
                                                                                                          .delete()
                                                                                                          .match(
                                                                                                          {
                                                                                                              user_id: accountData.acc_id,
                                                                                                              status_code: 1
                                                                                                          })
                                                                                                          .gte("created_at", new Date(Math.floor(datetime_ms / 1000) * 1000).toISOString())
                                                                                                          .lte("created_at", new Date(Math.ceil(datetime_ms / 1000) * 1000).toISOString());

                if (transactionError2)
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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminFailures2.from("accounts")
                                                                                                  .update(
                                                                                                  {
                                                                                                      failure_freq: accountData.failure_freq - 1
                                                                                                  })
                                                                                                  .eq("acc_id", accountData.acc_id);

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

                const { data: _kioskData2, error: kioskError2 } = await supabaseAdminFailures2.from("kiosks")
                                                                                              .update(
                                                                                              {
                                                                                                  failure_freq: kioskData.failure_freq - 1
                                                                                              })
                                                                                              .eq("kiosk_id", transactionData.kiosk_id);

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
