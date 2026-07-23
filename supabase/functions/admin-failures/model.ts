interface FailureJoinData
{
    user_id: string;
    kiosk_id: string;
    created_at: Date;
    oil_weight: number;
    price: number;
    status_code: number;
    accounts:
    {
        legacy_id: string;
        full_name: string;
        phone_number: string;
    } | null;
}

interface AdminFailureData
{
    timestamp: Date;
    user_id: string;
    kiosk_id: string;
    fullname: string;
    phone_number: string;
    oil_weight: number;
    price: number;
    failure_code: number;
}

export type { FailureJoinData, AdminFailureData };