interface TransactionJoinData
{
    user_id: string;
    kiosk_id: string;
    created_at: Date;
    oil_weight: number;
    price: number;
    accounts:
    {
        legacy_id: string;
        full_name: string;
        phone_number: string;
        bank_accno: string;
        bank_name: number;
    } | null;
}

interface AdminTransactionData
{
    timestamp: Date;
    user_id: string;
    kiosk_id: string;
    fullname: string;
    phone_number: string;
    accno: string;
    institution_name: number;
    oil_weight: number;
    price: number;
}

export type { TransactionJoinData, AdminTransactionData };