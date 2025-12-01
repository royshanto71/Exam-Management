/*
  # Admit Card Redesign & Settings
  
  ## Query Description:
  1. Creates `university_settings` table for dynamic configuration.
  2. Adds parent and code columns to `students` table.
  3. Sets up RLS policies.

  ## Metadata:
  - Schema-Category: "Structural"
  - Impact-Level: "Medium"
  - Requires-Backup: false
  - Reversible: true
*/

-- 1. Create Settings Table
CREATE TABLE IF NOT EXISTS university_settings (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  uni_name text DEFAULT 'National University',
  uni_sub_header text DEFAULT 'Bangladesh',
  logo_url text DEFAULT 'https://upload.wikimedia.org/wikipedia/en/thumb/c/cd/National_University%2C_Bangladesh_logo.svg/1200px-National_University%2C_Bangladesh_logo.svg.png',
  admit_title text DEFAULT 'Admit Card',
  controller_name text DEFAULT 'Badruzzaman',
  controller_sign_url text, -- URL to signature image
  principal_sign_placeholder text DEFAULT 'Seal and Signature of Principal',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE university_settings ENABLE ROW LEVEL SECURITY;

-- Public Read Policy
CREATE POLICY "Public can read settings" ON university_settings
  FOR SELECT USING (true);

-- Admin Write Policy (assuming authenticated users are admins)
CREATE POLICY "Admins can update settings" ON university_settings
  FOR ALL USING (auth.role() = 'authenticated');

-- 2. Update Students Table
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS father_name text,
ADD COLUMN IF NOT EXISTS mother_name text,
ADD COLUMN IF NOT EXISTS exam_code text,
ADD COLUMN IF NOT EXISTS college_code text,
ADD COLUMN IF NOT EXISTS center_code text,
ADD COLUMN IF NOT EXISTS photo_url text;
