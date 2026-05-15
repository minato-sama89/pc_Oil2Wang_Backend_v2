// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { InfosData } from "./model.ts";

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

    const supabaseInfos = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            const { data: infoData, error: infoError } = await supabaseInfos.from("infos")
                                                                            .select("title, message")
                                                                            .lt("starts_at", new Date().toISOString())
                                                                            .gt("expires_at", new Date().toISOString())
                                                                            .in("target_role", ["all", "user"]);

            if (infoError || !infoData)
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
                const response: InfosData [] = infoData?.map((el) =>
                ({
                    title: el.title,
                    message: el.message
                })) ?? [];

                const random_index: number = Math.floor(Math.random() * response.length);

                return new Response(JSON.stringify(response[random_index]),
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
