-- ShopKawaii: skema awal
-- Jalankan di Supabase > SQL Editor (sekali saja).

create extension if not exists "pgcrypto";

-- ===== Pengaturan (1 baris saja) =====
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  kurs_cny numeric not null default 2250,
  kurs_thb numeric not null default 470,
  kurs_updated_at timestamptz,
  admin_shopee_pct numeric not null default 10,     -- % potongan admin Shopee
  checkout_shopee numeric not null default 10000,   -- nominal checkout di Shopee saat live
  jastip_persen numeric not null default 0,         -- fee jastip % dari harga barang
  jastip_per_item numeric not null default 0,       -- fee jastip Rp per item
  markup_default_pct numeric not null default 40,
  cargo_cn_per_kg numeric not null default 45000,   -- cargo China -> Indonesia per kg
  maskapai_aktif text not null default 'transnusa',
  bagasi_kg_aktif numeric not null default 20,
  maskapai jsonb not null default '[]'::jsonb,      -- daftar tarif bagasi/cargo per maskapai
  rekening text not null default '',                -- contoh: BCA 1234567890 a.n. ...
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict do nothing;

-- ===== Kategori / etalase =====
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  urutan int not null default 0,
  created_at timestamptz not null default now()
);

-- ===== Barang / stok =====
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  category_id uuid references categories(id) on delete set null,
  asal text not null default 'TH' check (asal in ('TH','CN','ID')),
  mata_uang text not null default 'THB' check (mata_uang in ('IDR','CNY','THB')),
  harga_beli numeric not null default 0,   -- dalam mata uang asal
  kurs numeric not null default 1,         -- kurs saat dicatat
  berat_gram numeric not null default 0,
  ongkos_cargo numeric not null default 0, -- Rp per pcs
  modal numeric not null default 0,        -- Rp per pcs (konversi + cargo)
  harga_jual numeric not null default 0,
  stok int not null default 0,
  foto_url text,
  catatan text,
  created_at timestamptz not null default now()
);
create index if not exists products_category_idx on products(category_id);

-- ===== Pembeli (cukup username) =====
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  created_at timestamptz not null default now()
);

-- ===== Sesi live =====
create table if not exists live_sessions (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  status text not null default 'aktif' check (status in ('aktif','selesai')),
  jastip_persen numeric not null default 0,
  jastip_per_item numeric not null default 0,
  created_at timestamptz not null default now(),
  selesai_at timestamptz
);

create table if not exists live_orders (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references live_sessions(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  nama_barang text not null,
  harga numeric not null default 0,  -- harga jual per pcs saat dipesan
  modal numeric not null default 0,  -- modal per pcs saat dipesan
  qty int not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists live_orders_session_idx on live_orders(session_id);

-- Status bayar per pembeli per sesi
create table if not exists live_tagihan (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references live_sessions(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  sudah_checkout boolean not null default false,
  sudah_transfer boolean not null default false,
  created_at timestamptz not null default now(),
  unique (session_id, customer_id)
);

-- ===== Catatan modal (uang masuk / keluar) =====
create table if not exists capital_entries (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  tipe text not null check (tipe in ('masuk','keluar')),
  kategori text not null default 'lainnya',
  keterangan text,
  nominal numeric not null default 0,
  created_at timestamptz not null default now()
);

-- ===== Keamanan: hanya user yang login (owner/karyawan) =====
do $$
declare t text;
begin
  foreach t in array array['settings','categories','products','customers','live_sessions','live_orders','live_tagihan','capital_entries']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "internal_all" on %I', t);
    execute format('create policy "internal_all" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Kurangi stok otomatis saat pesanan live dibuat / diubah / dihapus
create or replace function sync_stok() returns trigger language plpgsql security definer as $$
begin
  if tg_op in ('UPDATE','DELETE') and old.product_id is not null then
    update products set stok = stok + old.qty where id = old.product_id;
  end if;
  if tg_op in ('INSERT','UPDATE') and new.product_id is not null then
    update products set stok = stok - new.qty where id = new.product_id;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists live_orders_stok on live_orders;
create trigger live_orders_stok after insert or update or delete on live_orders
  for each row execute function sync_stok();

-- Realtime untuk layar live
do $$
begin
  begin execute 'alter publication supabase_realtime add table live_orders'; exception when others then null; end;
  begin execute 'alter publication supabase_realtime add table live_tagihan'; exception when others then null; end;
  begin execute 'alter publication supabase_realtime add table customers'; exception when others then null; end;
  begin execute 'alter publication supabase_realtime add table products'; exception when others then null; end;
end $$;

-- Storage foto barang (bucket publik, upload hanya user login)
insert into storage.buckets (id, name, public) values ('produk', 'produk', true)
  on conflict (id) do nothing;
drop policy if exists "produk_upload" on storage.objects;
create policy "produk_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'produk');
drop policy if exists "produk_update" on storage.objects;
create policy "produk_update" on storage.objects for update to authenticated
  using (bucket_id = 'produk');
drop policy if exists "produk_delete" on storage.objects;
create policy "produk_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'produk');

-- Kategori awal
insert into categories (nama, urutan) values
  ('Baju', 1), ('Celana', 2), ('Tas', 3), ('Aksesoris', 4), ('Skincare', 5), ('Snack', 6)
on conflict do nothing;
