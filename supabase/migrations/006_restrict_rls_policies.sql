-- Restrict RLS policies to prevent public write access
-- This migration removes public INSERT/UPDATE/DELETE permissions
-- Admin operations should be done through authenticated API routes

-- ============================================
-- REMOVE PUBLIC WRITE POLICIES
-- ============================================

-- Drop existing public write policies
DROP POLICY IF EXISTS "Allow public insert" ON facilities;
DROP POLICY IF EXISTS "Allow public update" ON facilities;
DROP POLICY IF EXISTS "Allow public delete" ON facilities;

DROP POLICY IF EXISTS "Allow public insert" ON facility_departments;
DROP POLICY IF EXISTS "Allow public update" ON facility_departments;
DROP POLICY IF EXISTS "Allow public delete" ON facility_departments;

DROP POLICY IF EXISTS "Allow public insert" ON facility_services;
DROP POLICY IF EXISTS "Allow public update" ON facility_services;
DROP POLICY IF EXISTS "Allow public delete" ON facility_services;

DROP POLICY IF EXISTS "Allow public insert" ON contacts;
DROP POLICY IF EXISTS "Allow public update" ON contacts;
DROP POLICY IF EXISTS "Allow public delete" ON contacts;

DROP POLICY IF EXISTS "Allow public insert" ON facility_relationships;
DROP POLICY IF EXISTS "Allow public update" ON facility_relationships;
DROP POLICY IF EXISTS "Allow public delete" ON facility_relationships;

-- ============================================
-- NOTE ON ADMIN OPERATIONS
-- ============================================
-- 
-- ⚠️ IMPORTANT: This migration removes public write access.
-- 
-- Before running this migration, you MUST update admin pages to use
-- API routes instead of direct Supabase client calls.
--
-- Admin operations should now be done through:
-- 1. Server-side API routes that check admin session cookies
-- 2. These API routes use Supabase service role key (server-side only)
-- 3. API routes are already created in /api/admin/facilities/*
--
-- Admin pages need to be updated to use these API routes:
-- - Instead of: supabase.from('facilities').insert(...)
-- - Use: fetch('/api/admin/facilities', { method: 'POST', ... })
--
-- If you run this migration before updating admin pages, write
-- operations will fail. Either:
-- 1. Update admin pages first, then run this migration, OR
-- 2. Comment out the DROP POLICY statements below to keep current behavior
--
-- ============================================
