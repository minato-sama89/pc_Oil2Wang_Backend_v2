-- 1. Create Custom ENUM Types
CREATE TYPE role_type AS ENUM ('admin', 'owner', 'user');
CREATE TYPE audience_type AS ENUM ('all', 'user', 'owner');

-- 2. Create ACCOUNTS Table
CREATE TABLE public.accounts (
    acc_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    legacy_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role role_type DEFAULT 'user',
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
    kiosk_id TEXT PRIMARY KEY,
    owner_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    pair_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    address TEXT,
    is_available BOOLEAN DEFAULT false,
    transaction_freq INT DEFAULT 0,
    failure_freq INT DEFAULT 0,
    accumulated_weight DECIMAL(10, 2) DEFAULT 0.00,
    accumulated_credit DECIMAL(10, 2) DEFAULT 0.00,
    sensor_data JSONB DEFAULT '{}'::jsonb,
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
    transaction_id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.accounts(acc_id) ON DELETE SET NULL,
    kiosk_id TEXT REFERENCES public.kiosks(kiosk_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    oil_weight DECIMAL(10, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    status_code INT DEFAULT 0
);

-- 5. Create INFOS Table
CREATE TABLE public.infos (
    info_id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    starts_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    audience audience_type DEFAULT 'all'
);

-- 6. Trigger Function for Auth Sync
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.accounts (acc_id, email, username, role)
    VALUES (
        new.id, 
        new.email, 
        COALESCE(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)), 
        'user'
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the Trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 7. Enable RLS (as requested, with no policies yet)
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiosks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.infos ENABLE ROW LEVEL SECURITY;
