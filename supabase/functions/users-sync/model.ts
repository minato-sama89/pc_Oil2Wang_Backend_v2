interface SyncData
{
    user_id: string;
    kiosk_id: string;
    oil_weight: number;
}

interface SyncDataEnd
{
    user_id: string;
    kiosk_id: string;
    oil_weight: number;
    price: number;
    failure: number;
}

export type { SyncData, SyncDataEnd };