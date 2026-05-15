// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";
import { UserformsData } from "./model.ts";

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

    const { icnum, username, fullname, email, address, phone_number, accno, institution_name } = await req.json();
    const url = new URL(req.url);
    const search_criteria = url.searchParams.get("username") ?? "";

    const supabaseUserforms = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "GET")
        {
            if (!search_criteria)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Variables not found"
                }),
                {
                    status: 400
                });
            }

            const { data: accountData, error: accountError } = await supabaseUserforms.from("accounts")
                                                                                      .select("legacy_id, \
                                                                                               full_name, \
                                                                                               email, \
                                                                                               address, \
                                                                                               phone_number, \
                                                                                               bank_accno, \
                                                                                               bank_name")
                                                                                      .match(
                                                                                       {
                                                                                           "username": search_criteria,
                                                                                           "role": "user"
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
                    status: 404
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
                    status: 200
                });
            }
        }
        else if (req.method === "POST")
        {
            const { data: accountData, error: userformsError } = await supabaseUserforms.from("accounts")
                                                                                        .update(
                                                                                         {
                                                                                             "legacy_id": icnum,
                                                                                             "full_name": fullname,
                                                                                             "email": email,
                                                                                             "address": address,
                                                                                             "phone_number": phone_number,
                                                                                             "bank_accno": accno,
                                                                                             "bank_name": institution_name
                                                                                         })
                                                                                        .eq("username", username);

            if (userformsError || !accountData)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid data inserted"
                }),
                {
                    status: 404
                });
            }
            else
            {
                return new Response(JSON.stringify(accountData),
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
