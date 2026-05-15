interface SensorData
{
    pair_id: string;
    door_latch: boolean;
    pump: boolean;
    valve_storage: boolean;
    valve_waste: boolean;
    led_r: boolean;
    led_g: boolean;
}

export type { SensorData };