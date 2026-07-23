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

    const supabaseAdminTransactions2 = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminTransactions2.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminTransactions2.from("accounts")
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
            const { user_id, kiosk_id, timestamp, oil_weight, price, status_code, inc_weight, inc_price } = await req.json();

            const { data: accountData, error: accountError } = await supabaseAdminTransactions2.from("accounts")
                                                                                               .select("acc_id, \
                                                                                                        accumulated_weight, \
                                                                                                        accumulated_credit, \
                                                                                                        transaction_freq")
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

            const { data: kioskData, error: kioskError } = await supabaseAdminTransactions2.from("kiosks")
                                                                                           .select("price_rate, \
                                                                                                    accumulated_weight, \
                                                                                                    accumulated_credit, \
                                                                                                    transaction_freq")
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

            if (req_id === 0)
            {
                const { data: _transactionData, error: transactionError } = await supabaseAdminTransactions2.from("transactions")
                                                                                                            .insert(
                                                                                                            {
                                                                                                                user_id: accountData.acc_id,
                                                                                                                kiosk_id: kiosk_id,
                                                                                                                oil_weight: parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                                price: parseFloat((parseFloat(oil_weight) * parseFloat(kioskData.price_rate)).toFixed(2)),
                                                                                                                status_code: parseInt(status_code)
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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminTransactions2.from("accounts")
                                                                                                      .update(
                                                                                                      {
                                                                                                          accumulated_weight: accountData.accumulated_weight + parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                          accumulated_credit: accountData.accumulated_credit + parseFloat((parseFloat(oil_weight) * parseFloat(kioskData.price_rate)).toFixed(2)),
                                                                                                          transaction_freq: accountData.transaction_freq + 1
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

                const { data: _kioskData2, error: kioskError2 } = await supabaseAdminTransactions2.from("kiosks")
                                                                                                  .update(
                                                                                                  {
                                                                                                      accumulated_weight: kioskData.accumulated_weight + parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                      accumulated_credit: kioskData.accumulated_credit + parseFloat((parseFloat(oil_weight) * parseFloat(kioskData.price_rate)).toFixed(2)),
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
                const datetime_ms = Date.parse(timestamp);
                const { data: _transactionData, error: transactionError } = await supabaseAdminTransactions2.from("transactions")
                                                                                                            .update(
                                                                                                            {
                                                                                                                oil_weight: parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                                price: parseFloat(parseFloat(price).toFixed(2)),
                                                                                                                status_code: parseInt(status_code)
                                                                                                            })
                                                                                                            .eq("user_id", accountData.acc_id)
                                                                                                            .gte("created_at", new Date(Math.floor(datetime_ms / 1000) * 1000).toISOString())
                                                                                                            .lte("created_at", new Date(Math.ceil(datetime_ms / 1000) * 1000).toISOString());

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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminTransactions2.from("accounts")
                                                                                                      .update(
                                                                                                      {
                                                                                                          accumulated_weight: accountData.accumulated_weight + parseFloat(parseFloat(inc_weight).toFixed(4)),
                                                                                                          accumulated_credit: accountData.accumulated_credit + parseFloat(parseFloat(inc_price).toFixed(2))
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

                const { data: _kioskData2, error: kioskError2 } = await supabaseAdminTransactions2.from("kiosks")
                                                                                                  .update(
                                                                                                  {
                                                                                                      accumulated_weight: kioskData.accumulated_weight + parseFloat(parseFloat(inc_weight).toFixed(4)),
                                                                                                      accumulated_credit: kioskData.accumulated_credit + parseFloat(parseFloat(inc_price).toFixed(2))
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
            else if (req_id === 2)
            {
                const datetime_ms = Date.parse(timestamp);
                const { data: _transactionData, error: transactionError } = await supabaseAdminTransactions2.from("transactions")
                                                                                                            .delete()
                                                                                                            .match(
                                                                                                            {
                                                                                                                user_id: accountData.acc_id,
                                                                                                                status_code: 0
                                                                                                            })
                                                                                                            .gte("created_at", new Date(Math.floor(datetime_ms / 1000) * 1000).toISOString())
                                                                                                            .lte("created_at", new Date(Math.ceil(datetime_ms / 1000) * 1000).toISOString());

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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminTransactions2.from("accounts")
                                                                                                      .update(
                                                                                                      {
                                                                                                          accumulated_weight: accountData.accumulated_weight - parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                          accumulated_credit: accountData.accumulated_credit - parseFloat((parseFloat(oil_weight) * parseFloat(kioskData.price_rate)).toFixed(2)),
                                                                                                          transaction_freq: accountData.transaction_freq - 1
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

                const { data: _kioskData2, error: kioskError2 } = await supabaseAdminTransactions2.from("kiosks")
                                                                                                  .update(
                                                                                                  {
                                                                                                      accumulated_weight: kioskData.accumulated_weight - parseFloat(parseFloat(oil_weight).toFixed(4)),
                                                                                                      accumulated_credit: kioskData.accumulated_credit - parseFloat((parseFloat(oil_weight) * parseFloat(kioskData.price_rate)).toFixed(2)),
                                                                                                      transaction_freq: kioskData.transaction_freq - 1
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
