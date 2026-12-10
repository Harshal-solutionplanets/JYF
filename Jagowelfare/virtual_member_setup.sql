-- ==========================================================
-- JYF Virtual Member & Partner Offers System - Database Setup
-- Run this SQL in your Supabase SQL Editor
-- ==========================================================

-- 1. Partner Companies & Offers Table
CREATE TABLE IF NOT EXISTS public.vm_companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name TEXT NOT NULL,
    offer_title TEXT NOT NULL,
    offer_description TEXT,
    category TEXT DEFAULT 'General',
    contact_phone TEXT,
    address TEXT,
    user_id TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Virtual Members Table
CREATE TABLE IF NOT EXISTS public.vm_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_name TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    member_code TEXT UNIQUE NOT NULL,
    user_id TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Offer Usage / Redemption Logs Table
CREATE TABLE IF NOT EXISTS public.vm_usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.vm_members(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.vm_companies(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    amount NUMERIC(12, 2) DEFAULT 0,
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries & filtering
CREATE INDEX IF NOT EXISTS idx_vm_companies_user_id ON public.vm_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_vm_members_user_id ON public.vm_members(user_id);
CREATE INDEX IF NOT EXISTS idx_vm_members_member_code ON public.vm_members(member_code);
CREATE INDEX IF NOT EXISTS idx_vm_usage_logs_member_id ON public.vm_usage_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_vm_usage_logs_company_id ON public.vm_usage_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_vm_usage_logs_used_at ON public.vm_usage_logs(used_at DESC);

-- Enable Row Level Security
ALTER TABLE public.vm_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vm_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vm_usage_logs ENABLE ROW LEVEL SECURITY;

-- Policies for vm_companies
DROP POLICY IF EXISTS "Allow read vm_companies" ON public.vm_companies;
CREATE POLICY "Allow read vm_companies" ON public.vm_companies
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin all vm_companies" ON public.vm_companies;
CREATE POLICY "Allow admin all vm_companies" ON public.vm_companies
    FOR ALL USING (auth.role() = 'authenticated');

-- Policies for vm_members
DROP POLICY IF EXISTS "Allow read vm_members" ON public.vm_members;
CREATE POLICY "Allow read vm_members" ON public.vm_members
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin all vm_members" ON public.vm_members;
CREATE POLICY "Allow admin all vm_members" ON public.vm_members
    FOR ALL USING (auth.role() = 'authenticated');

-- Policies for vm_usage_logs
DROP POLICY IF EXISTS "Allow read vm_usage_logs" ON public.vm_usage_logs;
CREATE POLICY "Allow read vm_usage_logs" ON public.vm_usage_logs
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert vm_usage_logs" ON public.vm_usage_logs;
CREATE POLICY "Allow insert vm_usage_logs" ON public.vm_usage_logs
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admin delete vm_usage_logs" ON public.vm_usage_logs;
CREATE POLICY "Allow admin delete vm_usage_logs" ON public.vm_usage_logs
    FOR DELETE USING (auth.role() = 'authenticated');
