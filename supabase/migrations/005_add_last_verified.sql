-- Add last_verified_at column to track when facility info was last confirmed accurate
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS last_verified_at timestamptz;

-- Optionally set existing facilities to their updated_at time as initial value
UPDATE facilities SET last_verified_at = updated_at WHERE last_verified_at IS NULL;

