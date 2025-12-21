-- Add website column to facilities table
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS website text;

