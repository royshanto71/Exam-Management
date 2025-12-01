/*
  # School Management System Schema
  
  ## Query Description: 
  This migration creates the necessary tables for the Student Portal and Admin Panel.
  It sets up 'students' and 'results' tables with Row Level Security (RLS) enabled.
  
  ## Structure Details:
  - Table: students
    - id (uuid, pk)
    - roll_number (text, unique)
    - name, college, session, subject, reg_number, student_type, exam_year, exam_center
  - Table: results
    - id (uuid, pk)
    - student_id (uuid, fk)
    - gpa, status
    - course_grades (jsonb)
  
  ## Security Implications:
  - RLS enabled on all tables.
  - Public Read access allowed (for student search).
  - Authenticated (Admin) Write access allowed.
*/

-- Create Students Table
CREATE TABLE IF NOT EXISTS public.students (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    roll_number text NOT NULL UNIQUE,
    name text NOT NULL,
    college text,
    session text,
    subject text,
    reg_number text,
    student_type text,
    exam_year text,
    exam_center text
);

-- Create Results Table
CREATE TABLE IF NOT EXISTS public.results (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
    gpa text,
    status text,
    course_grades jsonb DEFAULT '[]'::jsonb,
    CONSTRAINT unique_student_result UNIQUE (student_id)
);

-- Enable RLS
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;

-- Policies for Students
CREATE POLICY "Enable read access for all users" ON public.students
    FOR SELECT USING (true);

CREATE POLICY "Enable insert/update for authenticated users only" ON public.students
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies for Results
CREATE POLICY "Enable read access for all users" ON public.results
    FOR SELECT USING (true);

CREATE POLICY "Enable insert/update for authenticated users only" ON public.results
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
