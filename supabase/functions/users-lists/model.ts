interface KioskListData
{
    kiosk_id: string;
    kiosk_address: string;
    price_rate: number;
    availability: boolean;
}

interface TransactionListData
{
    kiosk_id: string;
    timestamp: string;
    oil_weight: number;
    price: number;
}

export type { KioskListData, TransactionListData };