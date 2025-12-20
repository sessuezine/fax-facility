-- HepFax Seed Data
-- Run this after 001_initial_schema.sql

-- ============================================
-- DEPARTMENT TYPES
-- ============================================
INSERT INTO department_types (name, code, description, sort_order) VALUES
  ('General Scheduling', 'general_scheduling', 'General appointment scheduling', 1),
  ('Radiology Scheduling', 'radiology_scheduling', 'Schedule imaging appointments', 2),
  ('Lab Scheduling', 'lab_scheduling', 'Schedule laboratory appointments', 3),
  ('Imaging Library', 'imaging_library', 'Request copies of past imaging studies', 4),
  ('Medical Records', 'medical_records', 'Request medical records', 5),
  ('Pathology', 'pathology', 'Pathology department for specimen reports', 6);

-- ============================================
-- SERVICE TYPES
-- ============================================
INSERT INTO service_types (name, code, category, sort_order) VALUES
  ('Ultrasound', 'us', 'imaging', 1),
  ('Ultrasound with Doppler', 'us_doppler', 'imaging', 2),
  ('CT Scan', 'ct', 'imaging', 3),
  ('MRI', 'mri', 'imaging', 4),
  ('X-Ray', 'xray', 'imaging', 5),
  ('Mammography', 'mammo', 'imaging', 6),
  ('PET Scan', 'pet', 'imaging', 7),
  ('Laboratory', 'lab', 'lab', 10),
  ('Pathology', 'pathology', 'lab', 11);

-- ============================================
-- SAMPLE FACILITIES
-- ============================================

-- Sutter Health
INSERT INTO facilities (id, name, organization, address, city, state, zip, lat, lng, general_phone, general_fax, hours, notes)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'Sutter Health - Fresno',
  'Sutter Health',
  '1600 E Kashian Lane',
  'Fresno',
  'CA',
  '93435',
  36.7378,
  -119.7871,
  '559-384-5960',
  '559-384-5961',
  '{"monday": {"open": "08:00", "close": "17:00"}, "tuesday": {"open": "08:00", "close": "17:00"}, "wednesday": {"open": "08:00", "close": "17:00"}, "thursday": {"open": "08:00", "close": "17:00"}, "friday": {"open": "08:00", "close": "17:00"}}',
  'Main imaging center'
);

-- Stanford Imaging
INSERT INTO facilities (id, name, organization, address, city, state, zip, lat, lng, general_phone, general_fax, hours)
VALUES (
  'b2c3d4e5-f6a7-8901-bcde-f23456789012',
  'Stanford Imaging Center',
  'Stanford Health Care',
  '300 Pasteur Dr',
  'Stanford',
  'CA',
  '94305',
  37.4346,
  -122.1609,
  '650-555-9876',
  '650-555-9877',
  '{"monday": {"open": "07:00", "close": "18:00"}, "tuesday": {"open": "07:00", "close": "18:00"}, "wednesday": {"open": "07:00", "close": "18:00"}, "thursday": {"open": "07:00", "close": "18:00"}, "friday": {"open": "07:00", "close": "18:00"}, "saturday": {"open": "08:00", "close": "12:00"}}'
);

-- Adventist Health Bakersfield
INSERT INTO facilities (id, name, organization, address, city, state, zip, lat, lng, general_phone, general_fax)
VALUES (
  'c3d4e5f6-a7b8-9012-cdef-345678901234',
  'Adventist Health Bakersfield',
  'Adventist Health',
  '2615 Chester Ave',
  'Bakersfield',
  'CA',
  '93301',
  35.3858,
  -119.0187,
  '661-555-1234',
  '661-555-1235'
);

-- ============================================
-- FACILITY DEPARTMENTS
-- ============================================

-- Sutter Health departments
INSERT INTO facility_departments (facility_id, department_type_id, phone, fax, notes)
SELECT 
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  dt.id,
  '559-384-5970',
  '559-384-5971',
  'Handles all imaging scheduling'
FROM department_types dt WHERE dt.code = 'radiology_scheduling';

INSERT INTO facility_departments (facility_id, department_type_id, phone, fax)
SELECT 
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  dt.id,
  '559-384-5980',
  '559-384-5981'
FROM department_types dt WHERE dt.code = 'imaging_library';

INSERT INTO facility_departments (facility_id, department_type_id, phone, fax)
SELECT 
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  dt.id,
  '559-384-5990',
  '559-384-5991'
FROM department_types dt WHERE dt.code = 'medical_records';

-- Stanford departments
INSERT INTO facility_departments (facility_id, department_type_id, phone, fax)
SELECT 
  'b2c3d4e5-f6a7-8901-bcde-f23456789012',
  dt.id,
  '650-555-9880',
  '650-555-9881'
FROM department_types dt WHERE dt.code = 'radiology_scheduling';

INSERT INTO facility_departments (facility_id, department_type_id, phone, fax)
SELECT 
  'b2c3d4e5-f6a7-8901-bcde-f23456789012',
  dt.id,
  '650-555-9890',
  '650-555-9891'
FROM department_types dt WHERE dt.code = 'imaging_library';

-- ============================================
-- FACILITY SERVICES
-- ============================================

-- Sutter Health services
INSERT INTO facility_services (facility_id, service_type_id)
SELECT 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', st.id
FROM service_types st WHERE st.code IN ('us', 'us_doppler', 'ct', 'xray', 'lab');

-- Stanford services (full imaging suite)
INSERT INTO facility_services (facility_id, service_type_id)
SELECT 'b2c3d4e5-f6a7-8901-bcde-f23456789012', st.id
FROM service_types st WHERE st.code IN ('us', 'us_doppler', 'ct', 'mri', 'xray', 'mammo', 'pet');

-- Adventist services
INSERT INTO facility_services (facility_id, service_type_id)
SELECT 'c3d4e5f6-a7b8-9012-cdef-345678901234', st.id
FROM service_types st WHERE st.code IN ('us', 'ct', 'xray', 'lab');

-- ============================================
-- SAMPLE CONTACTS
-- ============================================

INSERT INTO contacts (facility_id, facility_department_id, name, role, phone, notes)
SELECT 
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  fd.id,
  'Laura Martinez',
  'Scheduler',
  '559-384-5972',
  'Very helpful, usually answers quickly'
FROM facility_departments fd 
JOIN department_types dt ON fd.department_type_id = dt.id
WHERE fd.facility_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' 
  AND dt.code = 'radiology_scheduling';

-- ============================================
-- SAMPLE FACILITY RELATIONSHIP
-- ============================================

-- Adventist Bakersfield records available at main hospital
INSERT INTO facility_relationships (facility_id, related_facility_id, relationship_type, notes)
VALUES (
  'c3d4e5f6-a7b8-9012-cdef-345678901234',
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'records_at',
  'Older records (pre-2022) may be at Sutter Fresno - call to verify'
);

