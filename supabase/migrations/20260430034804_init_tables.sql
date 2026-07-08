-- 1. Create Custom ENUM Types
CREATE TYPE user_role AS ENUM ('admin', 'owner', 'user');
CREATE TYPE target_role AS ENUM ('all', 'owner', 'user');

-- 2. Create ACCOUNTS Table
CREATE TABLE public.accounts (
    acc_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    legacy_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role user_role DEFAULT 'user',
    address TEXT,
    phone_number TEXT,
    bank_accno TEXT,
    bank_name INT,
    transaction_freq INT DEFAULT 0,
    failure_freq INT DEFAULT 0,
    accumulated_weight DECIMAL(10, 2) DEFAULT 0.00,
    accumulated_credit DECIMAL(10, 2) DEFAULT 0.00,
    CONSTRAINT accounts_transaction_freq_check CHECK (transaction_freq >= 0),
    CONSTRAINT accounts_failure_freq_check CHECK (failure_freq >= 0)
);

-- 3. Create KIOSKS Table
CREATE TABLE public.kiosks (
    kiosk_id TEXT PRIMARY KEY NOT NULL,
    owner_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    pair_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    address TEXT,
    is_available BOOLEAN DEFAULT false,
    transaction_freq INT DEFAULT 0,
    failure_freq INT DEFAULT 0,
    accumulated_weight DECIMAL(10, 2) DEFAULT 0.00,
    accumulated_credit DECIMAL(10, 2) DEFAULT 0.00,
    sensor_data JSONB DEFAULT '{"weight_scale": 0.0, "density_sensor": 0.0, "level_sensor": 0.0}'::jsonb,
    price_rate DECIMAL(10, 2) DEFAULT 2.50,
    price_min DECIMAL(10, 2) DEFAULT 1.50,
    price_max DECIMAL(10, 2) DEFAULT 3.50,
    last_ping TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT price_range_check CHECK (price_rate >= price_min AND price_rate <= price_max),
    CONSTRAINT kiosks_transaction_freq_check CHECK (transaction_freq >= 0),
    CONSTRAINT kiosks_failure_freq_check CHECK (failure_freq >= 0)
);

-- 4. Create TRANSACTIONS Table
CREATE TABLE public.transactions (
    transaction_id SERIAL PRIMARY KEY NOT NULL,
    user_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    kiosk_id TEXT REFERENCES public.kiosks(kiosk_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    oil_weight DECIMAL(10, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    status_code INT DEFAULT 0,
    backup_delete JSONB DEFAULT '{}'::jsonb,
    CONSTRAINT oil_weight_check CHECK (oil_weight >= 0),
    CONSTRAINT price_check CHECK (price >= 0)
);

-- 5. Create INFOS Table
CREATE TABLE public.infos (
    info_id UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    starts_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    target_role target_audience DEFAULT 'all',
    CONSTRAINT check_future_dates CHECK (starts_at >= created_at AND expires_at >= created_at)
);

-- 6. Trigger Function for Copying Relevant Data Into Profile Table
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.accounts (acc_id, email, username, role)
    VALUES (
        new.id, 
        new.email, 
        COALESCE(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)), 
        COALESCE(new.raw_user_meta_data->>'role', 'user')
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Trigger Function for Backing Up Basic Account Data Before Account Deletion
CREATE OR REPLACE FUNCTION public.handle_before_user_delete()
RETURNS trigger AS $$
BEGIN
    UPDATE public.transactions
    SET backup_delete = jsonb_build_object(
        'legacy_id', OLD.legacy_id,
        'username', OLD.username,
        'email', OLD.email
    )
    WHERE user_id = OLD.acc_id;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Create the Post-Auth Trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 9. Create the Pre-Delete Trigger
CREATE TRIGGER before_account_deleted
    BEFORE DELETE ON public.accounts
    FOR EACH ROW EXECUTE PROCEDURE public.handle_before_user_delete();

-- 10. Enable RLS (as requested, with no policies yet)
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiosks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.infos ENABLE ROW LEVEL SECURITY;