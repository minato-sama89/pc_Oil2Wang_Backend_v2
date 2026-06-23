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

export type { AdminFailureData };