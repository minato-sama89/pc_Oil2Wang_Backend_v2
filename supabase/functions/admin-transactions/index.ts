// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { TransactionJoinData, AdminTransactionData } from "./model.ts";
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

    const supabaseAdminTransactions = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminTransactions.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminTransactions.from("accounts")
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

    if (authData2?.role !== "admin" && authData2.role !== "owner")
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
            const search_string = url.searchParams.get("search_string") ?? "";

            if (!owner_username && authData2?.role === "admin" && !search_string)
            {
                const { data: transactionData, error: transactionError } = await supabaseAdminTransactions.from("transactions")
                                                                                                          .select(`user_id,
                                                                                                                   kiosk_id,
                                                                                                                   created_at,
                                                                                                                   oil_weight,
                                                                                                                   price,
                                                                                                                   accounts!acc_id(
                                                                                                                       legacy_id,
                                                                                                                       full_name,
                                                                                                                       phone_number,
                                                                                                                       bank_accno,
                                                                                                                       bank_name)`)
                                                                                                          .eq("status_code", 0)
                                                                                                          .order("created_at",
                                                                                                          {
                                                                                                              ascending: false 
                                                                                                          })
                                                                                                          .range(parseInt(skip),
                                                                                                                 parseInt(limit))
                                                                                                          .overrideTypes<TransactionJoinData []>();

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
                else
                {
                    const response: AdminTransactionData [] = [];

                    for (let index = 0; index <= transactionData.length - 1; index++)
                    {
                        response.push(
                        {
                            timestamp: transactionData[index]?.created_at,
                            user_id: transactionData[index]?.accounts?.legacy_id ?? "",
                            kiosk_id: transactionData[index]?.kiosk_id,
                            fullname: transactionData[index]?.accounts?.full_name ?? "",
                            phone_number: transactionData[index]?.accounts?.phone_number ?? "",
                            accno: transactionData[index]?.accounts?.bank_accno ?? "",
                            institution_name: transactionData[index]?.accounts?.bank_name ?? 0,
                            oil_weight: transactionData[index]?.oil_weight,
                            price: transactionData[index]?.price
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (!owner_username && authData2?.role === "admin" && search_string)
            {
                const { data: transactionData, error: transactionError } = await supabaseAdminTransactions.from("transactions")
                                                                                                          .select(`user_id,
                                                                                                                   kiosk_id,
                                                                                                                   created_at,
                                                                                                                   oil_weight,
                                                                                                                   price,
                                                                                                                   accounts!acc_id(
                                                                                                                       legacy_id,
                                                                                                                       full_name,
                                                                                                                       phone_number,
                                                                                                                       bank_accno,
                                                                                                                       bank_name)`)
                                                                                                          .eq("status_code", 0)
                                                                                                          .or("accounts!acc_id.legacy_id.ilike.%" + search_string + "%" + 
                                                                                                              ",accounts!acc_id.full_name.ilike.%" + search_string + "%")
                                                                                                          .order("created_at",
                                                                                                          {
                                                                                                              ascending: false 
                                                                                                          })
                                                                                                          .range(parseInt(skip),
                                                                                                                 parseInt(limit))
                                                                                                          .overrideTypes<TransactionJoinData []>();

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
                else
                {
                    const response: AdminTransactionData[] = [];

                    for (let index = 0; index <= transactionData.length - 1; index++)
                    {
                        response.push(
                        {
                            timestamp: transactionData[index]?.created_at,
                            user_id: transactionData[index]?.accounts?.legacy_id ?? "",
                            kiosk_id: transactionData[index]?.kiosk_id,
                            fullname: transactionData[index]?.accounts?.full_name ?? "",
                            phone_number: transactionData[index]?.accounts?.phone_number ?? "",
                            accno: transactionData[index]?.accounts?.bank_accno ?? "",
                            institution_name: transactionData[index]?.accounts?.bank_name ?? 0,
                            oil_weight: transactionData[index]?.oil_weight,
                            price: transactionData[index]?.price
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (owner_username && authData2?.role === "owner" && !search_string)
            {
                const { data: accountData, error: accountError } = await supabaseAdminTransactions.from("accounts")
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

                const { data: kioskData, error: kioskError } = await supabaseAdminTransactions.from("kiosks")
                                                                                              .select("kiosk_id")
                                                                                              .eq("owner_id", accountData.acc_id);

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

                const { data: transactionData, error: transactionError } = await supabaseAdminTransactions.from("transactions")
                                                                                                          .select(`user_id,
                                                                                                                   kiosk_id,
                                                                                                                   created_at,
                                                                                                                   oil_weight,
                                                                                                                   price,
                                                                                                                   accounts!acc_id(
                                                                                                                       legacy_id,
                                                                                                                       full_name,
                                                                                                                       phone_number,
                                                                                                                       bank_accno,
                                                                                                                       bank_name)`)
                                                                                                          .in("kiosk_id", kioskData.map((data) => data.kiosk_id))
                                                                                                          .eq("status_code", 0)
                                                                                                          .order("created_at",
                                                                                                          {
                                                                                                              ascending: false 
                                                                                                          })
                                                                                                          .range(parseInt(skip),
                                                                                                                 parseInt(limit))
                                                                                                          .overrideTypes<TransactionJoinData []>();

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
                else
                {
                    const response: AdminTransactionData[] = [];

                    for (let index = 0; index <= transactionData.length - 1; index++)
                    {
                        response.push(
                        {
                            timestamp: transactionData[index]?.created_at,
                            user_id: transactionData[index]?.accounts?.legacy_id ?? "",
                            kiosk_id: transactionData[index]?.kiosk_id,
                            fullname: transactionData[index]?.accounts?.full_name ?? "",
                            phone_number: transactionData[index]?.accounts?.phone_number ?? "",
                            accno: transactionData[index]?.accounts?.bank_accno ?? "",
                            institution_name: transactionData[index]?.accounts?.bank_name ?? 0,
                            oil_weight: transactionData[index]?.oil_weight,
                            price: transactionData[index]?.price
                        });
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (owner_username && authData2?.role === "owner" && search_string)
            {
                const { data: accountData, error: accountError } = await supabaseAdminTransactions.from("accounts")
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

                const { data: kioskData, error: kioskError } = await supabaseAdminTransactions.from("kiosks")
                                                                                              .select("kiosk_id")
                                                                                              .eq("owner_id", accountData.acc_id);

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

                const { data: transactionData, error: transactionError } = await supabaseAdminTransactions.from("transactions")
                                                                                                          .select("user_id, \
                                                                                                                   kiosk_id, \
                                                                                                                   created_at, \
                                                                                                                   oil_weight, \
                                                                                                                   price, \
                                                                                                                   accounts!acc_id( \
                                                                                                                       legacy_id,\
                                                                                                                       full_name, \
                                                                                                                       phone_number, \
                                                                                                                       bank_accno, \
                                                                                                                       bank_name)")
                                                                                                          .in("kiosk_id", kioskData.map((data) => data.kiosk_id))
                                                                                                          .eq("status_code", 0)
                                                                                                          .or("accounts!acc_id.legacy_id.ilike.%" + search_string + "%" + 
                                                                                                              ",accounts!acc_id.full_name.ilike.%" + search_string + "%")
                                                                                                          .order("created_at",
                                                                                                          {
                                                                                                              ascending: false 
                                                                                                          })
                                                                                                          .range(parseInt(skip),
                                                                                                                 parseInt(limit))
                                                                                                          .overrideTypes<TransactionJoinData []>();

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
                else
                {
                    const response: AdminTransactionData[] = [];

                    for (let index = 0; index <= transactionData.length - 1; index++)
                    {
                        response.push(
                        {
                            timestamp: transactionData[index]?.created_at,
                            user_id: transactionData[index]?.accounts?.legacy_id ?? "",
                            kiosk_id: transactionData[index]?.kiosk_id,
                            fullname: transactionData[index]?.accounts?.full_name ?? "",
                            phone_number: transactionData[index]?.accounts?.phone_number ?? "",
                            accno: transactionData[index]?.accounts?.bank_accno ?? "",
                            institution_name: transactionData[index]?.accounts?.bank_name ?? 0,
                            oil_weight: transactionData[index]?.oil_weight,
                            price: transactionData[index]?.price
                        });
                    }

                    return new Response(JSON.stringify(response),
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
