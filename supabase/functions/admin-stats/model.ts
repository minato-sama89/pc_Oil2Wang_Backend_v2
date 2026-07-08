interface KioskData
{
    total_weight: number;
    total_credit: number;
}

interface AdminStatsData
{
    accumulated_weight: number;
    accumulated_credit: number;
    transaction_freq: number;
    failure_freq: number;
    users_qty: number;
    kiosk_qty: number;
}

export type { KioskData, AdminStatsData };