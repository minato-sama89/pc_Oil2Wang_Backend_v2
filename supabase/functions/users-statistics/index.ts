// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { StatisticsData } from "./model.ts";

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

    const url = new URL(req.url);
    const username = url.searchParams.get("username") ?? "";

    const supabaseStatistics = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            const { data: accountData, error: accountError } = await supabaseStatistics.from("accounts")
                                                                                       .select("legacy_id, \
                                                                                                accumulated_weight, \
                                                                                                accumulated_credit, \
                                                                                                transaction_freq, \
                                                                                                failure_freq")
                                                                                       .eq("username", username)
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
            else
            {
                const response: StatisticsData =
                {
                    username: username,
                    user_id: accountData?.legacy_id,
                    accumulated_weight: accountData?.accumulated_weight,
                    accumulated_credit: accountData?.accumulated_credit,
                    transaction_freq: accountData?.transaction_freq,
                    failure_freq: accountData?.failure_freq
                };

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
