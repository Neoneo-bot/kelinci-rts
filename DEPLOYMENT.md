# Panduan Deployment Kelinci RTS (GitHub + Supabase + Vercel)

## 1. Setup Database Supabase
1. Buat project baru di [Supabase](https://supabase.com/).
2. Buka menu **SQL Editor** di dashboard Supabase.
3. Salin dan jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql).
4. Buka **Project Settings → API**, catat:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`) — *hanya untuk server/Vercel, jangan ditaruh di frontend!*

## 2. Push ke GitHub
```bash
git init
git add .
git commit -m "Deploy Kelinci RTS + Daily Leaderboard"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

## 3. Deploy ke Vercel
1. Login ke [Vercel](https://vercel.com/) → **Add New Project** → pilih repository GitHub Anda.
2. Biarkan **Framework Preset** = `Other` (konfigurasi sudah diatur di `vercel.json`).
3. Tambahkan **Environment Variables** di Vercel:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GAME_SESSION_SECRET` (isi string acak rahasia, mis. 32+ karakter)
4. Klik **Deploy**. Setelah selesai, game dapat dimainkan publik melalui URL Vercel Anda (`https://<nama-project>.vercel.app`).
