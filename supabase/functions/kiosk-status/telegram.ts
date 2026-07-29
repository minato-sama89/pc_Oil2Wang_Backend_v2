const notifyKioskAvailability = async (kiosk_id: string,
                                       availability: boolean,
                                       oil_weight: number = 0.0,
                                       price: number = 0.0) =>
{
    try
    {
        const telegramApi = Deno.env.get("TELEGRAM_API");
        const telegramToken = Deno.env.get("TELEGRAM_TOKEN");
        const url = (telegramApi || "") + (telegramToken || "") + "/sendMessage";

        if (availability == false)
        {
            const text = "📣 ATTENTION! 📣 \n\nKiosk with ID " + kiosk_id + " has been disabled. Thank you.";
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
        else if (availability == true && oil_weight && price)
        {
            const text = "🎉 SUCCESS! 🎉 \n\nKiosk with ID " + kiosk_id + " has been re-enabled. " + oil_weight.toFixed(4) +
                         "kg of used oil at RM" + price + " had been pumped into storage tank. Thank you.";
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
        else
        {
            const text = "🚧 ERROR! 🚧 \n\nSome problem occurs during toggling " + kiosk_id +
                         " availability. Please check logs for more details.";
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

export { notifyKioskAvailability };