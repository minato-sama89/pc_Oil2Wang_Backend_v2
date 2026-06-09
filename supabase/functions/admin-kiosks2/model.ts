interface SensorData
{
    weight_scale: number;
    density_sensor: number;
    level_sensor: number;
    ping_time: number;
}

interface PriceData
{
    price_rate: number;
    price_min: number;
    price_max: number;
}

interface AdminKioskData
{
    kiosk_id: string;
    owner_id: string;
    kiosk_address: string;
    accumulated_weight: number;
    accumulated_credit: number;
    transaction_freq: number;
    failure_freq: number;
    sensors: SensorData;
    price_data: PriceData;
    availability: boolean;
}

export type { AdminKioskData };