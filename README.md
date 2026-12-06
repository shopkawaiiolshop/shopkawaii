# ShopKawaii

Aplikasi internal olshop (PWA, bisa di-"Add to Home Screen" di Android & iOS).

**Fitur**
- **Live Shopee**: catat pesanan dengan cepat: username (autocomplete / tambah baru 1 ketukan), pilih etalase → barang (atau tambah barang baru cukup nama + harga), qty, simpan. Rekap per pembeli dengan alur *checkout Shopee Rp10.000 + transfer BCA sisanya*, tombol salin rekap, dan status checkout/transfer.
- **Kalkulator**
  - Thailand: Baht → IDR + cargo pesawat (pilih maskapai) → modal, saran harga jual, untung (nominal & %).
  - China: perbandingan Taobao vs 1688 (harga, ongkir lokal, MOQ, cargo) → mana yang lebih murah.
  - Ongkir/Cargo: berat aktual vs volume, bandingkan semua maskapai TH→ID.
  - Jastip: fee % dan/atau per item, total tagihan, bagian checkout vs transfer, untung.
- **Stok** dengan foto (langsung dari kamera, otomatis dikompres), kategori/etalase, modal & untung.
- **Catatan modal**: uang masuk/keluar per bulan, saldo modal.
- **Pengaturan**: kurs (otomatis harian + manual), % admin Shopee, nominal checkout, fee jastip, markup, tarif tiap maskapai (paket bagasi & per kg), rekening.

Tanpa Supabase, aplikasi berjalan dalam **Mode Lokal** (data hanya di perangkat itu), cocok untuk mencoba.

---

## 1. Jalankan di komputer

```bash
npm install
npm run dev
```

## 2. Setup Supabase

1. Buat project di <https://supabase.com> (region Singapore).
2. **SQL Editor** → tempel isi `supabase/migrations/001_init.sql` → Run, lalu lakukan hal yang sama untuk `002_grants.sql`.
3. **Authentication → Users → Add user → Create new user**: buat akun owner & karyawan.
   Login aplikasi cukup pakai **username**, jadi isi email dengan format `username@shopkawaii.app`
   (contoh `susanti@shopkawaii.app`) dan centang **Auto Confirm User**. Tidak ada email yang dikirim.
   Akun dengan email biasa (mis. gmail) tetap bisa login dengan mengetik email lengkap.
   Lalu di **Authentication → Providers → Email**, matikan *Allow new users to sign up* supaya orang luar tidak bisa daftar.
4. **Project Settings → API**: salin *Project URL* dan *anon public key* ke file `.env`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## 3. Deploy ke Cloudflare Workers

Konfigurasi ada di `wrangler.jsonc`: Worker menyajikan folder `dist` (dengan fallback SPA)
dan endpoint `GET /api/kurs` dari `worker/index.ts` (kurs CNY/THB, di-cache 6 jam).

1. Cloudflare Dashboard → **Workers & Pages → Create → Import a repository** → pilih repo ini.
2. Build command: `npm run build` · Deploy command: `npx wrangler deploy`.
3. **Settings → Build → Variables and secrets** (variabel *build*, bukan runtime):
   tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Nilai ini ditanam saat `vite build`.
4. Setiap push ke `main` otomatis di-deploy ulang.

Ikon aplikasi dibuat dari `public/icon-source.png` dengan `npm run icons`.

## 4. Pasang di HP

- **Android (Chrome)**: buka URL → menu ⋮ → *Add to Home screen* / *Install app*.
- **iPhone (Safari)**: buka URL → tombol Share → *Add to Home Screen*.

## Catatan tarif maskapai

Tarif bagasi/cargo Bangkok → Jakarta (TransNusa, AirAsia, Batik Air, Citilink) yang terisi awal adalah **perkiraan**.
Harga berubah tergantung tanggal & cara beli, jadi cek di app/website maskapai lalu perbarui di **Pengaturan → Cargo pesawat**.
