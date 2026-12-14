# SBA — CV Sumber Berkat Abadi

Website integrated construction partner + admin CRM untuk **CV Sumber Berkat Abadi**: katalog material, prefabrikasi modular, jasa konstruksi, Estimator RAB, quotation PDF, dan manajemen lead.

## Fitur

- Landing page editorial bergaya Hously (Manrope + Inter).
- Katalog 22 produk: material, prefabrikasi (Apple Cabin, Meeting Pod, Sleeping Pod, Bathroom Pod, Toilet Pod, dll.), dan jasa.
- Detail produk dengan spesifikasi, harga, dan **rincian harga bahan (BOM)** sampai produk siap.
- Estimator RAB dengan pilihan kota, penyimpanan quotation, dan PPN 11% pada quotation resmi.
- Cetak quotation 1 halaman A4 dan unduhan PDF.
- Login user (registrasi + dashboard quotation) dan login admin (CRM: leads, follow-up, produk, proyek, quotation).
- RAB hanya dapat diakses setelah login; area admin hanya untuk role admin.

## Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| User | `user@sumberberkatabadi.co.id` | `User#2026` |
| Admin / CRM | `demo@sumberberkatabadi.co.id` | `Demo#2026` |
| Admin utama | `admin@sumberberkatabadi.co.id` | `SBA#2026` |

## Menjalankan lokal

1. Salin `.env.example` menjadi `.env.local`, lalu isi kredensial Supabase:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_DB_URL` (connection string Postgres dari Supabase)
2. Jalankan:

```bash
npm install
npm run build
npm run start
```

Buka `http://localhost:4000`. Tabel database dibuat otomatis saat pertama kali terhubung ke Supabase.

## Deploy ke Vercel

- Frontend di-build ke `client-dist`.
- API Express berjalan sebagai Vercel Function melalui `api/index.js`.
- Konfigurasi ada di `vercel.json`; Node.js runtime yang dipakai adalah Node 24.
- Environment variables yang perlu diatur di Vercel (Production/Preview/Development): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_DB_URL`.
- Database yang dipakai adalah **Supabase Postgres**, sehingga data login, quotation, dan CRM tersimpan permanen.
