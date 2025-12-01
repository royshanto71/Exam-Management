/*
  # Security Policies (RLS)
  Enables Row Level Security for students and results tables.

  ## Query Description:
  1. Enables RLS on 'students' and 'results' tables.
  2. Adds policies to allow PUBLIC read access (so students can search).
  3. Adds policies to allow AUTHENTICATED (Admin) write access (insert/update).

  ## Metadata:
  - Schema-Category: "Security"
  - Impact-Level: "High"
  - Requires-Backup: false
  - Reversible: true

  ## Security Implications:
  - RLS Status: Enabled
  - Policy Changes: Yes
*/

-- Enable RLS
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;

-- Students Table Policies
-- 1. Allow public to read (for search)
CREATE POLICY "Public students are viewable by everyone"
  ON students FOR SELECT
  USING ( true );

-- 2. Allow admins to insert
CREATE POLICY "Admins can insert students"
  ON students FOR INSERT
  WITH CHECK ( auth.role() = 'authenticated' );

-- 3. Allow admins to update
CREATE POLICY "Admins can update students"
  ON students FOR UPDATE
  USING ( auth.role() = 'authenticated' );

-- Results Table Policies
-- 1. Allow public to read
CREATE POLICY "Public results are viewable by everyone"
  ON results FOR SELECT
  USING ( true );

-- 2. Allow admins to insert
CREATE POLICY "Admins can insert results"
  ON results FOR INSERT
  WITH CHECK ( auth.role() = 'authenticated' );

-- 3. Allow admins to update
CREATE POLICY "Admins can update results"
  ON results FOR UPDATE
  USING ( auth.role() = 'authenticated' );
