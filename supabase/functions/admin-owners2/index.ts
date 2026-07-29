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

    const supabaseAdminOwners2 = createClient(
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

    const { data: authData, error: authError } = await supabaseAdminOwners2.auth.getUser(authHeader.split(" ")[1]);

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

    const { data: authData2, error: authError2 } = await supabaseAdminOwners2.from("accounts")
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
        if (req.method === "POST")
        {
            const url = new URL(req.url);
            const req_id = parseInt(url.pathname.split("/")[2]);
            const { owner_username, owner_password, owner_id, owner_fullname, owner_address } = await req.json(); 

            if (req_id === 0 && authData2?.role === "admin")
            {
                if (!owner_username || !owner_password)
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

                const supabaseSystemOwners = createClient(
                    Deno.env.get("SUPABASE_URL") ?? "",
                    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
                );

                const email = owner_username + "@test.com";
                const { data: registerData, error: registerError } = await supabaseSystemOwners.auth.admin.createUser(
                {
                    email: email,
                    password: owner_password,
                    email_confirm: true,
                    user_metadata:
                    {
                        username: owner_username,
                        role: "owner"
                    }
                });

                if (registerError?.code === "user_already_exists" || registerError?.code === "email_exists")
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Username/email already taken"
                    }),
                    {
                        status: 409,
                        headers: corsHeaders
                    });
                }
                else if (registerError?.code === "weak_password" || registerError?.code === "validation_failed")
                {
                    return new Response(JSON.stringify(
                    {
                        status: "Error",
                        message: "Registration rejected"
                    }),
                    {
                        status: 403,
                        headers: corsHeaders
                    });
                }

                const { data: _accountData, error: accountError } = await supabaseAdminOwners2.from("accounts")
                                                                                              .update(
                                                                                              {
                                                                                                  role: "owner",
                                                                                                  legacy_id: owner_id,
                                                                                                  full_name: owner_fullname,
                                                                                                  address: owner_address
                                                                                              })
                                                                                              .eq("username", owner_username);

                if (accountError)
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
                    return new Response(JSON.stringify(registerData),
                    {
                        status: 201,
                        headers: corsHeaders
                    });
                }
            }
            else if (req_id === 1)
            {
                const { data: _accountData, error: accountError } = await supabaseAdminOwners2.from("accounts")
                                                                                              .update(
                                                                                              {
                                                                                                  full_name: owner_fullname,
                                                                                                  address: owner_address
                                                                                              })
                                                                                              .eq("legacy_id", owner_id);

                if (accountError)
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
            else if (req_id === 2 && authData2?.role === "admin")
            {
                const { data: accountData, error: accountError } = await supabaseAdminOwners2.from("accounts")
                                                                                             .select("acc_id")
                                                                                             .eq("legacy_id", owner_id)
                                                                                             .single();

                if (accountError)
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

                const { data: _accountData2, error: accountError2 } = await supabaseAdminOwners2.from("accounts")
                                                                                                .delete()
                                                                                                .eq("legacy_id", owner_id);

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

                const supabaseSystemOwners = createClient(
                    Deno.env.get("SUPABASE_URL") ?? "",
                    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
                );

                const { data: _authData, error: authError } = await supabaseSystemOwners.auth.admin.deleteUser(accountData.acc_id);

                if (authError)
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
