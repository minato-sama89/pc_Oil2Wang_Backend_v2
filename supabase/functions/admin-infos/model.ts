enum UserRole
{
    all = "all",
    owner = "owner",
    user = "user"
}

interface AdminInfoData
{
    title: string;
    message: string;
    created_at: Date;
    starts_at: Date;
    expires_at: Date;
    target_role: UserRole;
}

export type { AdminInfoData };