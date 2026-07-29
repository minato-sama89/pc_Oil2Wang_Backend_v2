// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { KioskSumData, AdminStatsData } from "./model.ts";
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

    const supabaseAdminStats = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminStats.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminStats.from("accounts")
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
            const owner_username = url.searchParams.get("owner") ?? "";

            if (owner_username.length === 0 && authData2?.role === "admin")
            {
                const { data: kioskData, error: kioskError } = await supabaseAdminStats.from("kiosks")
                                                                                       .select(`accumulated_weight:accumulated_weight.sum(),
                                                                                                accumulated_credit:accumulated_credit.sum()`)
                                                                                       .single<KioskSumData>();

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

                const [ countSuccess, countFailure ] = await Promise.all(
                [
                    supabaseAdminStats.from("transactions")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .eq("status_code", 0),
                    supabaseAdminStats.from("transactions")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .gt("status_code", 0)
                ]);

                if (countSuccess.error || countFailure.error || !countSuccess || !countFailure)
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

                const [ countAccounts, countKiosks ] = await Promise.all(
                [
                    supabaseAdminStats.from("accounts")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .eq("role", "user"),
                    supabaseAdminStats.from("kiosks")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                ]);

                if (countAccounts.error || countKiosks.error || !countAccounts || !countKiosks)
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
                    const response: AdminStatsData = 
                    {
                        accumulated_weight: kioskData?.accumulated_weight ?? 0,
                        accumulated_credit: kioskData?.accumulated_credit ?? 0,
                        transaction_freq: countSuccess.count || 0,
                        failure_freq: countFailure.count || 0,
                        users_qty: countAccounts.count || 0,
                        kiosk_qty: countKiosks.count || 0
                    };

                    return new Response(JSON.stringify(response),
                    {
                        status: 200,
                        headers: corsHeaders
                    });
                }
            }
            else if (owner_username.length !== 0 && authData2?.role === "owner")
            {
                const { data: accountData, error: accountError } = await supabaseAdminStats.from("accounts")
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

                const { data: kioskData, error: kioskError } = await supabaseAdminStats.from("kiosks")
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

                const { data: kioskData2, error: kioskError2 } = await supabaseAdminStats.from("kiosks")
                                                                                         .select(`accumulated_weight:accumulated_weight.sum(),
                                                                                                  accumulated_credit:accumulated_credit.sum()`)
                                                                                         .eq("owner_id", accountData.acc_id)
                                                                                         .single<KioskSumData>();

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

                const [ countSuccess, countFailure ] = await Promise.all(
                [
                    supabaseAdminStats.from("transactions")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .in("kiosk_id", kioskData.map((data) => data.kiosk_id))
                                      .eq("status_code", 0),
                    supabaseAdminStats.from("transactions")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .in("kiosk_id", kioskData.map((data) => data.kiosk_id))
                                      .gt("status_code", 0)
                ]);

                if (countSuccess.error || countFailure.error || !countSuccess || !countFailure)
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

                const [ countAccounts, countKiosks ] = await Promise.all(
                [
                    supabaseAdminStats.from("accounts")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .eq("role", "user"),
                    supabaseAdminStats.from("kiosks")
                                      .select("*",
                                      {
                                          count: "exact",
                                          head: true
                                      })
                                      .eq("owner_id", accountData.acc_id)
                ]);

                if (countAccounts.error || countKiosks.error || !countAccounts || !countKiosks)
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
                    const response: AdminStatsData = 
                    {
                        accumulated_weight: kioskData2?.accumulated_weight ?? 0.0,
                        accumulated_credit: kioskData2?.accumulated_credit ?? 0.0,
                        transaction_freq: countSuccess.count || 0,
                        failure_freq: countFailure.count || 0,
                        users_qty: countAccounts.count || 0,
                        kiosk_qty: countKiosks.count || 0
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
                message: error.message,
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
                message: "Unknown Error",
            }),
            {
                status: 500,
                headers: corsHeaders
            });
        }
    }
});
