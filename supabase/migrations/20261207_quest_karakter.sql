-- Sinkronisasi quest harian + karakter pilihan.
-- Jalankan di Supabase → SQL Editor (aman dijalankan ulang).

-- 1) Karakter pilihan per akun
alter table public.profiles add column if not exists karakter text;
alter table public.profiles drop constraint if exists profiles_karakter_check;
alter table public.profiles add constraint profiles_karakter_check
  check (karakter is null or karakter in ('dara','bima','sari','rafi','nia','yosua','maria','elia'));

-- 2) Progres quest per pengguna per hari (tanggal WIB, dikirim klien sebagai 'YYYY-MM-DD')
create table if not exists public.quest_progress (
  user_id       uuid not null references auth.users(id) on delete cascade,
  date          date not null,
  done          text[] not null default '{}',
  completed_all boolean not null default false,
  updated_at    timestamptz not null default now(),
  primary key (user_id, date),
  constraint quest_progress_done_len check (coalesce(array_length(done, 1), 0) <= 10)
);

alter table public.quest_progress enable row level security;

drop policy if exists "quest_progress_select_own" on public.quest_progress;
drop policy if exists "quest_progress_insert_own" on public.quest_progress;
drop policy if exists "quest_progress_update_own" on public.quest_progress;

create policy "quest_progress_select_own" on public.quest_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "quest_progress_insert_own" on public.quest_progress
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "quest_progress_update_own" on public.quest_progress
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Catatan: pengguna harus sudah boleh meng-UPDATE baris profilnya sendiri (sudah dipakai
-- untuk streak di aplikasi), jadi kolom karakter tidak butuh kebijakan baru.
