-- Menambahkan kolom stage ('Live' | 'Development') pada tabel public.projects
-- untuk menandai proyek yang sudah live atau masih dalam pengembangan.
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

alter table public.projects
  add column if not exists stage text not null default 'Development';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'projects_stage_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_stage_check check (stage in ('Live', 'Development'));
  end if;
end $$;

update public.projects
set stage = 'Live'
where slug in ('minori-ai-rcr', 'wynnsea-agent');
