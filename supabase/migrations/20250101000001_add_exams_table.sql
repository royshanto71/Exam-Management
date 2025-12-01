/*
  # Add Exams Table and Link to Students
  
  ## Structure Details:
  - Create `exams` table to store exam metadata and course structures.
  - Add `exam_id` foreign key to `students` table.
  - Enable RLS for `exams`.
*/

create table if not exists exams (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  year text not null,
  details jsonb -- Stores subjects and course structure
);

-- Add foreign key to students if it doesn't exist
do $$
begin
    if not exists (select 1 from information_schema.columns where table_name = 'students' and column_name = 'exam_id') then
        alter table students add column exam_id uuid references exams(id);
    end if;
end $$;

-- RLS Policies for Exams
alter table exams enable row level security;

create policy "Enable read access for all users" on exams
  for select using (true);

create policy "Enable insert for authenticated users only" on exams
  for insert with check (auth.role() = 'authenticated');

create policy "Enable update for authenticated users only" on exams
  for update using (auth.role() = 'authenticated');

create policy "Enable delete for authenticated users only" on exams
  for delete using (auth.role() = 'authenticated');
