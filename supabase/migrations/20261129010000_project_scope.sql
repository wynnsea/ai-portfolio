-- Menambahkan kolom scope ('Profesional' | 'Personal') pada tabel public.projects
-- untuk memisahkan proyek kerja/klien dan proyek pribadi.
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

alter table public.projects
  add column if not exists scope text not null default 'Personal';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'projects_scope_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_scope_check check (scope in ('Profesional', 'Personal'));
  end if;
end $$;

update public.projects
set scope = 'Profesional'
where slug = 'minori-ai-rcr';
