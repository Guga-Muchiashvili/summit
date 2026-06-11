# 🚀 Vercel-ზე ატვირთვა (full serverless)

აპი მზადაა Vercel-ისთვის: backend = serverless function, ბაზა = **Turso** (libSQL,
SQLite-თავსებადი, უფასო), frontend = Vite static. ორი Vercel პროექტი (ორივე Vercel-ზე).

> საბოლოო deploy შენი ანგარიშებით კეთდება (Vercel + Turso + Google Cloud) — ქვემოთ ნაბიჯ-ნაბიჯ.

---

## 1. უფასო Turso ბაზა
1. გადი **https://turso.tech** → შექმენი ანგარიში (GitHub-ით).
2. Dashboard → **Create Database** (აირჩიე ახლო რეგიონი).
3. ბაზის გვერდზე აიღე:
   - **Database URL** (იწყება `libsql://...`)
   - **Create Token** → **auth token**
4. შეინახე ორივე — ქვემოთ დაგჭირდება.

## 2. კოდი GitHub-ზე
```bash
cd "C:\Users\My Computer\Desktop\code\summit"
git remote add origin https://github.com/<შენი-სახელი>/summit.git
git push -u origin master
```
(`.env` და `.data/` არ აიტვირთება — `.gitignore`-შია.)

## 3. Backend (Vercel პროექტი #1)
1. **vercel.com** → **Add New → Project** → import შენი repo.
2. **Root Directory: `server`**  ·  Framework Preset: **Other**.
3. **Environment Variables**:
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | `libsql://...` (Turso URL) |
   | `TURSO_AUTH_TOKEN` | Turso token |
   | `GEN_PROVIDER` | `local` |
   | `GOOGLE_CLIENT_ID` | შენი client id |
   | `GOOGLE_CLIENT_SECRET` | შენი secret |
   | `GOOGLE_REDIRECT_URI` | `https://<backend>.vercel.app/api/calendar/callback` |
   | `CLIENT_URL` | `https://<frontend>.vercel.app` |
   | `SCHEDULER_ENABLED` | `false` |
   | `CORS_ORIGIN` | `*` |
4. **Deploy** → დაიმახსოვრე backend URL (მაგ. `https://summit-api.vercel.app`).

## 4. Frontend (Vercel პროექტი #2)
1. **Add New → Project** → იგივე repo.
2. **Root Directory: `client`**  ·  Framework: **Vite** (ავტომატურად).
3. **Environment Variable**: `VITE_API_BASE` = `https://<backend>.vercel.app`
4. **Deploy** → frontend URL (მაგ. `https://summit.vercel.app`).

## 5. Google Cloud განახლება
1. [Credentials](https://console.cloud.google.com/apis/credentials) → შენი OAuth client → **Authorized redirect URIs** → დაამატე:
   ```
   https://<backend>.vercel.app/api/calendar/callback
   ```
2. backend-ის env-ში `GOOGLE_REDIRECT_URI` და `CLIENT_URL` რეალური URL-ებით განაახლე → **Redeploy**.

## 6. მზადაა
გახსენი **`https://<frontend>.vercel.app`** ნებისმიერი მოწყობილობიდან (ტელეფონი/კომპიუტერი) —
მონაცემები Turso-შია, ანუ ყველგან ერთი და იგივეა. Google Calendar-ს იქვე დააკავშირებ.

---

### შენიშვნები
- **Cron:** Vercel serverless-ზე node-cron არ მუშაობს — ამიტომ `SCHEDULER_ENABLED=false`.
  rollover (ახალი დღის/კვირის გეგმა, ჯარიმები) ხდება **lazy**, ყოველ მოთხოვნაზე. სურვილისამებრ
  დაამატე [Vercel Cron](https://vercel.com/docs/cron-jobs) რომ დღეში ერთხელ მოხვდეს `/health`-ს.
- **ლოკალური მონაცემები** (`server/.data/export.json`) Turso-ში ავტომატურად არ გადადის — ონლაინ
  ვერსია სუფთად იწყება; მიზნები იქვე დაამატე.
- **ლოკალურად** ისევ მუშაობს ცვლილებების გარეშე: `file:.data/app.db` (Turso არ სჭირდება).
