# pijetin aja

Website antrian pijat berbasis Next.js, Prisma, dan PostgreSQL Supabase.

## Menyiapkan Supabase

1. Di dashboard Supabase, buka **Project Settings → Database → Connect**.
2. Salin connection string PostgreSQL untuk **Transaction pooler** ke `DATABASE_URL`. Pastikan URL berakhir dengan `?pgbouncer=true`.
3. Salin connection string PostgreSQL untuk **Direct connection** ke `DIRECT_URL`. Jika jaringan lokal tidak mendukung IPv6, gunakan **Session pooler** sebagai direct URL.
4. Salin `.env.example` sebagai `.env`, lalu isi URL database, `AUTH_SECRET`, `IP_SALT`, `THERAPIST_USERNAME`, dan `THERAPIST_PASSWORD`. Jangan commit file `.env`.
   - Password terapis minimal 12 karakter.
   - Buat `AUTH_SECRET` dan `IP_SALT` berbeda menggunakan generator rahasia.
   - Di PowerShell, hasilkan nilai acak dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` (jalankan dua kali untuk kedua variabel).
   - Jika password database berisi karakter khusus, URL-encode password tersebut.
5. Jalankan:

   ```sh
   npm run db:push
   ```

6. Buka **Supabase → SQL Editor**, lalu jalankan isi `prisma/partial-index.sql`.
7. Buat akun terapis dan layanan awal:

   ```sh
   npm run db:seed
   ```

## Menjalankan lokal

```sh
npm install
npm run dev
```

## Deployment ke Vercel

Impor repository ke Vercel, lalu isi semua variabel dari `.env` pada **Project Settings → Environment Variables** untuk Production, Preview, dan Development. Gunakan nilai yang sama dengan `.env` lokal, jangan memasukkan file `.env` ke repository. Deploy ulang setelah mengubah variabel.

Pastikan Supabase mengizinkan koneksi dari Vercel. `DATABASE_URL` dipakai aplikasi melalui Transaction pooler, sementara `DIRECT_URL` dipakai Prisma untuk operasi skema.
