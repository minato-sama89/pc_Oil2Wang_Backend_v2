// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { UserformsData } from "./model.ts";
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

    const supabaseUsersUserforms = createClient(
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

    const { data: authData, error: authError } = await supabaseUsersUserforms.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseUsersUserforms.from("accounts")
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

    if (authData2?.role !== "user")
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
            const search_criteria = url.searchParams.get("username") ?? "";

            if (!search_criteria)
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

            const { data: accountData, error: accountError } = await supabaseUsersUserforms.from("accounts")
                                                                                           .select("legacy_id, \
                                                                                                    full_name, \
                                                                                                    email, \
                                                                                                    address, \
                                                                                                    phone_number, \
                                                                                                    bank_accno, \
                                                                                                    bank_name")
                                                                                           .match(
                                                                                           {
                                                                                               username: search_criteria,
                                                                                               role: "user"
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
            else
            {
                const response: UserformsData =
                {
                    icnum: accountData?.legacy_id,
                    username: search_criteria,
                    fullname: accountData?.full_name,
                    email: accountData?.email,
                    address: accountData?.address,
                    phone_number: accountData?.phone_number,
                    accno: accountData?.bank_accno,
                    institution_name: accountData?.bank_name
                };

                return new Response(JSON.stringify(response),
                {
                    status: 200,
                    headers: corsHeaders
                });
            }
        }
        else if (req.method === "POST")
        {
            const { icnum, username, fullname, email, address, phone_number, accno, institution_name } = await req.json();

            const { data: _accountData, error: userformsError } = await supabaseUsersUserforms.from("accounts")
                                                                                             .update(
                                                                                             {
                                                                                                 legacy_id: icnum,
                                                                                                 full_name: fullname,
                                                                                                 email: email,
                                                                                                 address: address,
                                                                                                 phone_number: phone_number,
                                                                                                 bank_accno: accno,
                                                                                                 bank_name: parseInt(institution_name)
                                                                                             })
                                                                                             .eq("username", username);


            if (userformsError)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid data inserted"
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
