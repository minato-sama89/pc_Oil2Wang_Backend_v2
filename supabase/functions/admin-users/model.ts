interface AdminUserData
{
    user_id: string;
    username: string;
    fullname: string;
    email: string;
    address: string;
    phone_number: string;
    accumulated_weight: number;
    accumulated_credit: number;
    transaction_freq: number;
    failure_freq: number;
}

export type { AdminUserData };