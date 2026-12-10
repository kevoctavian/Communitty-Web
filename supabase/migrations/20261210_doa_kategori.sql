-- Kategori pokok doa (opsional). Aplikasi tetap berjalan tanpa kolom ini (kategori dianggap 'lainnya').
alter table public.prayer_requests add column if not exists kategori text;
alter table public.prayer_requests drop constraint if exists prayer_requests_kategori_check;
alter table public.prayer_requests add constraint prayer_requests_kategori_check
  check (kategori is null or kategori in ('syukur','keluarga','pergumulan','kesembuhan','studi_kerja','komunitas','bangsa','lainnya'));
