// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";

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

    const { username, password } = await req.json();

    const supabaseDelete = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    try
    {
        if (req.method === "POST")
        {
            const { data: accountData, error: accountError } = await supabaseDelete.from("accounts")
                                                                                   .select("acc_id, email")
                                                                                   .match({"username": username, "role": "user"})
                                                                                   .single();

            if (accountError || !accountData)
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "User not found"
                }),
                {
                    status: 404
                });
            }

            const { data: _deleteData, error: deleteError } = await supabaseDelete.auth.signInWithPassword(
            {
                email: accountData.email,
                password: password
            });

            if (deleteError?.code === "invalid_credentials" || deleteError?.code === "email_not_confirmed")
            {
                return new Response(JSON.stringify(
                {
                    status: "Error",
                    message: "Invalid username or password" 
                }),
                {
                    status: 401
                });
            }
            else
            {
                const { data: deleteData, error: deleteError } = await supabaseDelete.auth.admin.deleteUser(accountData.acc_id);

                if (deleteError || !deleteData)
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Invalid user account" 
                    }),
                    {
                        status: 401
                    });
                }
                else
                {
                    return new Response(JSON.stringify(deleteData),
                    {
                        status: 200
                    });
                }
            }
        }
        else
        {
            return new Response(JSON.stringify(
            {
                error: "Invalid HTTP/S method"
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
