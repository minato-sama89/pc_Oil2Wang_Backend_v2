interface AdminTransactionData
{
    timestamp: Date;
    user_id: string;
    kiosk_id: string;
    fullname: string;
    phone_number: string;
    accno: string;
    institution_name: string;
    oil_weight: number;
    price: number;
}

export type { AdminTransactionData };