-- HepFax Database Schema
-- Run this in your Supabase SQL Editor

-- ============================================
-- Enable Extensions
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============================================
-- LOOKUP TABLES
-- ============================================

-- Department Types (who you call for what purpose)
CREATE TABLE department_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Service Types (what services a facility offers)
CREATE TABLE service_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL, -- 'imaging', 'lab', 'other'
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CORE TABLES
-- ============================================

-- Facilities (the main entity)
CREATE TABLE facilities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  organization TEXT, -- "Adventist Health", "Sutter", "Kaiser", etc.
  
  -- Address
  address TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  
  -- Location for map/distance queries
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  location GEOGRAPHY(POINT, 4326), -- PostGIS for distance calculations
  
  -- General contact (fallback)
  general_phone TEXT,
  general_fax TEXT,
  
  -- Hours stored as JSONB for flexibility
  -- Format: { "monday": { "open": "08:00", "close": "17:00" }, ... }
  hours JSONB,
  
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for location-based queries
CREATE INDEX facilities_location_idx ON facilities USING GIST (location);
CREATE INDEX facilities_organization_idx ON facilities (organization);
CREATE INDEX facilities_city_idx ON facilities (city);

-- Facility Departments (contact points at a facility)
CREATE TABLE facility_departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  department_type_id UUID NOT NULL REFERENCES department_types(id),
  
  phone TEXT,
  fax TEXT,
  
  -- Override facility hours for this department
  hours JSONB,
  
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(facility_id, department_type_id)
);

CREATE INDEX facility_departments_facility_idx ON facility_departments (facility_id);

-- Facility Services (what services a facility offers)
CREATE TABLE facility_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  service_type_id UUID NOT NULL REFERENCES service_types(id),
  
  available BOOLEAN DEFAULT true,
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(facility_id, service_type_id)
);

CREATE INDEX facility_services_facility_idx ON facility_services (facility_id);

-- Contacts (people you know at facilities)
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  facility_department_id UUID REFERENCES facility_departments(id) ON DELETE SET NULL,
  
  name TEXT NOT NULL,
  role TEXT, -- "Scheduler", "Tech", "Manager", etc.
  phone TEXT,
  email TEXT,
  
  notes TEXT,
  last_contacted TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX contacts_facility_idx ON contacts (facility_id);

-- Facility Relationships (links between facilities)
CREATE TABLE facility_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  related_facility_id UUID NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  
  -- Type of relationship
  relationship_type TEXT NOT NULL, -- 'records_at', 'affiliated_with', 'refers_to'
  
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CHECK (facility_id != related_facility_id)
);

CREATE INDEX facility_relationships_facility_idx ON facility_relationships (facility_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-update location geography from lat/lng
CREATE OR REPLACE FUNCTION update_facility_location()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    NEW.location = ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER facility_location_trigger
  BEFORE INSERT OR UPDATE ON facilities
  FOR EACH ROW
  EXECUTE FUNCTION update_facility_location();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER facilities_updated_at
  BEFORE UPDATE ON facilities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER facility_departments_updated_at
  BEFORE UPDATE ON facility_departments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE department_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility_relationships ENABLE ROW LEVEL SECURITY;

-- Public read access for all tables (adjust as needed for your auth setup)
CREATE POLICY "Allow public read" ON department_types FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON service_types FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON facilities FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON facility_departments FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON facility_services FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON contacts FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON facility_relationships FOR SELECT USING (true);

-- For now, allow public write (you can restrict this later with auth)
CREATE POLICY "Allow public insert" ON facilities FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON facilities FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON facilities FOR DELETE USING (true);

CREATE POLICY "Allow public insert" ON facility_departments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON facility_departments FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON facility_departments FOR DELETE USING (true);

CREATE POLICY "Allow public insert" ON facility_services FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON facility_services FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON facility_services FOR DELETE USING (true);

CREATE POLICY "Allow public insert" ON contacts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON contacts FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON contacts FOR DELETE USING (true);

CREATE POLICY "Allow public insert" ON facility_relationships FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON facility_relationships FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON facility_relationships FOR DELETE USING (true);

