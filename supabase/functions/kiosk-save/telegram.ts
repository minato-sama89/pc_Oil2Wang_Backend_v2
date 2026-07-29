const notifyKioskTransaction = async (kiosk_id: string,
                                      user_id: string,
                                      oil_weight: number = 0.0,
                                      price: number = 0.0,
                                      status_code: number = 0) =>
{
    try
    {
        const telegramApi = Deno.env.get("TELEGRAM_API");
        const telegramToken = Deno.env.get("TELEGRAM_TOKEN");
        const url = (telegramApi || "") + (telegramToken || "") + "/sendMessage";

        if (kiosk_id && user_id && oil_weight && price && status_code === 0)
        {
            const text = "🎉 SUCCESS! 🎉 \n\nUser ID " + user_id + " on Kiosk ID " + kiosk_id + " successfully sold " +
                         oil_weight.toFixed(4) + "kg of used oil at RM" + price.toFixed(2) + ".";

            const response = await fetch(url,
            {
                method: "POST",
                headers: 
                {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(
                {
                    chat_id: Deno.env.get("TELEGRAM_CHATID"),
                    text: text
                })
            });

            return response.json();
        }
        else if (kiosk_id && user_id && oil_weight && price && status_code === 1)
        {
            const text = "📣 ATTENTION! 📣 \n\nUser ID " + user_id + " on Kiosk ID " + kiosk_id + " failed to sell " +
                         oil_weight.toFixed(4) + "kg of used oil at RM" + price.toFixed(2) +
                         ", due to amount of oil inserted into kiosk is too small.";

            const response = await fetch(url,
            {
                method: "POST",
                headers: 
                {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(
                {
                    chat_id: Deno.env.get("TELEGRAM_CHATID"),
                    text: text
                })
            });

            return response.json();
        }
        else if (kiosk_id && user_id && oil_weight && price && status_code === 2)
        {
            const text = "📣 ATTENTION! 📣 \n\nUser ID " + user_id + " on Kiosk ID " + kiosk_id + " failed to sell " +
                         oil_weight.toFixed(4) + "kg of used oil at RM" + price.toFixed(2) +
                         ", due to wrong liquid types inserted into kiosk.";

            const response = await fetch(url,
            {
                method: "POST",
                headers: 
                {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(
                {
                    chat_id: Deno.env.get("TELEGRAM_CHATID"),
                    text: text
                })
            });

            if (oil_weight >= Number(Deno.env.get("TELEGRAM_WARN_WASTE")))
            {
                await notifyKioskWasteTank(url, kiosk_id);
            }

            return response.json();
        }
        else
        {
            const text = "🚧 ERROR! 🚧 \n\nSome problem occurs during transaction.";

            const response = await fetch(url,
            {
                method: "POST",
                headers: 
                {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(
                {
                    chat_id: Deno.env.get("TELEGRAM_CHATID"),
                    text: text
                })
            });

            return response.json();
        }
    }
    catch (error)
    {
        return error;
    }
};

const notifyKioskWasteTank = async (url: string,
                                    kiosk_id: string) =>
{
    const text = "🚨 WARNING! 🚨 \n\nPlease check " + kiosk_id + " waste tank. It might get overflowed.";

    const response = await fetch(url,
    {
        method: "POST",
        headers: 
        {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(
        {
            chat_id: Deno.env.get("TELEGRAM_CHATID"),
            text: text
        })
    });

    return response.json();
}

export { notifyKioskTransaction };