-- Add notes column to facility_services for capturing restrictions, dx requirements, etc.
ALTER TABLE facility_services ADD COLUMN IF NOT EXISTS notes text;

-- Add comment for documentation
COMMENT ON COLUMN facility_services.notes IS 'Service-specific notes like dx restrictions, insurance requirements, etc.';

