/*
  # Add Exam Year to Students Table
  
  ## Query Description:
  Adds the 'exam_year' column to the students table if it doesn't exist.
  This is required for the Result Sheet display.

  ## Metadata:
  - Schema-Category: "Structural"
  - Impact-Level: "Low"
  - Requires-Backup: false
  - Reversible: true
*/

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'exam_year') THEN
        ALTER TABLE students ADD COLUMN exam_year text;
    END IF;
END $$;
