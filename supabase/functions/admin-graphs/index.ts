// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { AdminGraphsData } from "./model.ts";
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

    const supabaseAdminGraphs = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminGraphs.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminGraphs.from("accounts")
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
                const { data: transactionData, error: transactionError } = await supabaseAdminGraphs.from("transactions")
                                                                                                    .select("created_at");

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
                    let index = 0;
                    const response: AdminGraphsData = 
                    {
                        hourlyData: [0, 0, 0, 0, 0, 0, 0, 0],
                        dailyData: [0, 0, 0, 0, 0, 0, 0],
                        monthlyData: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                    };

                    for (index == 0; index <= transactionData.length - 1; index++)
                    {
                        const hour = new Date(transactionData[index].created_at).getHours();
                        const day = new Date(transactionData[index].created_at).getDay();
                        const month = new Date(transactionData[index].created_at).getMonth();

                        if (hour < 3)
                        {
                            response.hourlyData[0] = response.hourlyData[0] + 1;
                        }
                        else if (hour >= 3 && hour < 6)
                        {
                            response.hourlyData[1] = response.hourlyData[1] + 1;
                        }
                        else if (hour >= 6 && hour < 9)
                        {
                            response.hourlyData[2] = response.hourlyData[2] + 1;
                        }
                        else if (hour >= 9 && hour < 12)
                        {
                            response.hourlyData[3] = response.hourlyData[3] + 1;
                        }
                        else if (hour >= 12 && hour < 15)
                        {
                            response.hourlyData[4] = response.hourlyData[4] + 1;
                        }
                        else if (hour >= 15 && hour < 18)
                        {
                            response.hourlyData[5] = response.hourlyData[5] + 1;
                        }
                        else if (hour >= 18 && hour < 21)
                        {
                            response.hourlyData[6] = response.hourlyData[6] + 1;
                        }
                        else
                        {
                            response.hourlyData[7] = response.hourlyData[7] + 1;
                        }

                        response.dailyData[day] = response.dailyData[day] + 1;
                        response.monthlyData[month] = response.monthlyData[month] + 1;
                    }

                    return new Response(JSON.stringify(response),
                    {
                        status: 200
                    });
                }
            }
            else if (owner_username.length !== 0 && authData2?.role === "owner")
            {
                const { data: accountData, error: accountError } = await supabaseAdminGraphs.from("accounts")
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

                const { data: kioskData, error: kioskError } = await supabaseAdminGraphs.from("kiosks")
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

                const { data: transactionData, error: transactionError } = await supabaseAdminGraphs.from("transactions")
                                                                                                    .select("created_at")
                                                                                                    .in("kiosk_id", kioskData.map((data) => data.kiosk_id));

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
                else
                {
                    let index = 0;
                    const response: AdminGraphsData = 
                    {
                        hourlyData: [0, 0, 0, 0, 0, 0, 0, 0],
                        dailyData: [0, 0, 0, 0, 0, 0, 0],
                        monthlyData: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                    };

                    for (index == 0; index <= transactionData.length - 1; index++)
                    {
                        const hour = new Date(transactionData[index].created_at).getHours();
                        const day = new Date(transactionData[index].created_at).getDay();
                        const month = new Date(transactionData[index].created_at).getMonth();

                        if (hour < 3)
                        {
                            response.hourlyData[0] = response.hourlyData[0] + 1;
                        }
                        else if (hour >= 3 && hour < 6)
                        {
                            response.hourlyData[1] = response.hourlyData[1] + 1;
                        }
                        else if (hour >= 6 && hour < 9)
                        {
                            response.hourlyData[2] = response.hourlyData[2] + 1;
                        }
                        else if (hour >= 9 && hour < 12)
                        {
                            response.hourlyData[3] = response.hourlyData[3] + 1;
                        }
                        else if (hour >= 12 && hour < 15)
                        {
                            response.hourlyData[4] = response.hourlyData[4] + 1;
                        }
                        else if (hour >= 15 && hour < 18)
                        {
                            response.hourlyData[5] = response.hourlyData[5] + 1;
                        }
                        else if (hour >= 18 && hour < 21)
                        {
                            response.hourlyData[6] = response.hourlyData[6] + 1;
                        }
                        else
                        {
                            response.hourlyData[7] = response.hourlyData[7] + 1;
                        }

                        response.dailyData[day] = response.dailyData[day] + 1;
                        response.monthlyData[month] = response.monthlyData[month] + 1;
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
