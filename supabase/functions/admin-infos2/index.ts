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

    const supabaseAdminInfos = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminInfos.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminInfos.from("accounts")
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
            const { title, message, created_at, starts_at, expires_at, target_role } = await req.json();

            if (req_id === 0)
            {
                const { data: _infoData, error: infoError } = await supabaseAdminInfos.from("infos")
                                                                                      .insert(
                                                                                      {
                                                                                          title: title,
                                                                                          message: message,
                                                                                          created_at: new Date(),
                                                                                          starts_at: new Date(starts_at),
                                                                                          expires_at: new Date(expires_at),
                                                                                          target_role: target_role
                                                                                      });

                if (infoError)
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
                        status: "OK"
                    }),
                    {
                        status: 200
                    });
                }
            }
            else if (req_id === 1)
            {
                const { data: infoData, error: infoError } = await supabaseAdminInfos.from("infos")
                                                                                     .update(
                                                                                     {
                                                                                         title: title,
                                                                                         message: message,
                                                                                         starts_at: starts_at,
                                                                                         expires_at: expires_at,
                                                                                         target_role: target_role
                                                                                     })
                                                                                     .eq("created_at", created_at);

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
                    return new Response(JSON.stringify(
                    {
                        status: "OK"
                    }),
                    {
                        status: 200
                    });
                }
            }
            else if (req_id === 2)
            {
                const { data: infoData, error: infoError } = await supabaseAdminInfos.from("infos")
                                                                                     .delete()
                                                                                     .eq("created_at", created_at);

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
                    return new Response(JSON.stringify(
                    {
                        status: "OK"
                    }),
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
