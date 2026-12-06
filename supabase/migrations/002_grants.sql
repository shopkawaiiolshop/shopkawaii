-- ShopKawaii: izin akses tabel untuk user yang login (owner/karyawan).
-- Project Supabase baru tidak otomatis memberi GRANT ke role "authenticated",
-- sehingga aplikasi mendapat "permission denied". Jalankan sekali di SQL Editor.
-- Akses tetap dibatasi RLS (lihat 001_init.sql): hanya user login, tidak untuk anon.

grant usage on schema public to authenticated;

grant select, insert, update, delete on table
  settings, categories, products, customers,
  live_sessions, live_orders, live_tagihan, capital_entries
to authenticated;

-- Tabel yang dibuat nanti otomatis ikut mendapat izin
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
