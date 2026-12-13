# 🗂️ Client Management System

A React Native (Expo) app. One codebase runs as a **website, an Android app (APK) and an iOS app**.
Backend: **Node.js + Express + MongoDB**. Photos are stored inside MongoDB as well (GridFS).

```
client-management-system/
├── backend/   ← API server (deployed to Render)
└── app/       ← React Native / Expo app (Web → Vercel, Android → APK)
```

---

## ✨ Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Login / Register (each admin's data is completely separate) | Login screen |
| 2 | Forgot password: 6-digit OTP sent to email or mobile number, then set a new password | "Forgot password?" |
| 3 | Dashboard + sidebar (☰ menu on mobile) | After login |
| 4 | Add client: photo, first/middle/surname, phone, email, address, date of birth, passport number + photo, ID card number + front/back photos | ➕ Add Client |
| 5 | Client cards (photo + name). Tap a card to open full details | Clients |
| 6 | Fast search by name, ID card number (with or without dashes), passport number, or phone | Search bar |
| 7 | 📦 Download All Details: ZIP folder (PDF + details.txt + details.json + all photos) | Client detail |
| 8 | 📄 PDF download (includes photos) | Client detail |
| 9 | 💬 WhatsApp share (details + a PDF link valid for 7 days). On mobile, the PDF file itself can also be shared | Client detail |
| 10 | Appointments: date, visa category, multiple countries, notes, status | Add/Edit client and client detail |
| 11 | 🔔 Automatic notifications 7, 3 and 1 days before an appointment and on the same day (adjustable in settings) | Notifications |
| 12 | Colourful UI on a white base, with emojis and animations (fade, bounce, count-up, floating emojis, pulse) | Everywhere |

> 🔐 **About passwords:** passwords are stored encrypted (bcrypt), so an existing password can never be shown to anyone, not even an admin. "Forgot password" sends an OTP and lets you set a new password. This is the secure way to do it.

---

## 🖥️ 1. Running it on your computer (testing)

**Requirement:** Node.js 22 (LTS) or newer → https://nodejs.org

### Backend
```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
# open .env and fill in MONGODB_URI + JWT_SECRET (see step 2)
npm run dev
```
Open `http://localhost:5000` in your browser. You should see `{"status":"ok 🚀"}`.

### App (web)
```bash
cd app
npm install
cp .env.example .env      # EXPO_PUBLIC_API_URL=http://localhost:5000
npm run web
```
The app opens in your browser.

### App (testing on a phone)
Install the **Expo Go** app on your phone, run `npx expo start`, and scan the QR code.
⚠️ `localhost` does not work from a phone. Put your computer's local IP in `.env` instead, e.g. `EXPO_PUBLIC_API_URL=http://192.168.1.5:5000`.

---

## ☁️ 2. MongoDB Atlas (free database)

1. Create an account at https://www.mongodb.com/cloud/atlas.
2. **Create → M0 Free** cluster.
3. **Database Access** → add a new user (username + password).
4. **Network Access** → **Add IP Address → Allow access from anywhere (0.0.0.0/0)**. Render needs this.
5. **Connect → Drivers** → copy the connection string:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/cms?retryWrites=true&w=majority
   ```
   `/cms` is the database name. If your password contains `@` or `#`, URL-encode it.

---

## 🚀 3. Deploying the backend (Render, free)

1. Upload the whole project to **GitHub** (new repo → `git push`). Do **not** upload your `.env` file; it is already in `.gitignore`.
2. Go to https://render.com → **New → Web Service** → select your repo.
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance:** Free
4. Add these **Environment Variables**:

| Key | Value |
|-----|-------|
| `MONGODB_URI` | Your Atlas connection string |
| `JWT_SECRET` | Any long random text (32+ characters) |
| `PUBLIC_API_URL` | `https://<your-service>.onrender.com` (you get this after the first deploy) |
| `CORS_ORIGINS` | `*` (or your Vercel URL later) |
| `DEV_MODE` | `false` (use `true` while testing: the OTP is shown on screen) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | For email OTP (see below) |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM` | For SMS OTP (optional) |

5. Click **Create Web Service**. After a few minutes you get a URL such as `https://cms-api.onrender.com`. Open it in a browser to check it works.

> 💡 Render's free plan goes to sleep after 15 minutes without traffic, so the first request can take 30–50 seconds. Reminders are not lost: the server checks for due reminders as soon as the app is opened. For an always-on server, use Render's paid plan ($7/month), or set up https://uptimerobot.com to ping `/api/health` every 10 minutes.

### 📧 Email OTP (Gmail)
1. Turn on **2-Step Verification** for your Gmail account.
2. Create an **App password** (16 characters) at https://myaccount.google.com/apppasswords.
3. In Render, set: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=you@gmail.com`, `SMTP_PASS=<app password>`.

### 📱 Mobile number OTP (SMS, optional)
Create an account at https://www.twilio.com, get your Account SID, Auth Token and a phone number, and add the `TWILIO_*` variables in Render.
If Twilio is not set up, an admin who enters their mobile number receives the OTP at their registered **email** instead.

---

## 🌐 4. Deploying the website (Vercel, free). Do this first

1. Go to https://vercel.com → **Add New → Project** → pick the same GitHub repo.
2. **Root Directory:** `app`
3. Framework: **Other**. Build settings are read from `app/vercel.json`:
   - Build Command: `npx expo export -p web`
   - Output Directory: `dist`
4. **Environment Variables:** `EXPO_PUBLIC_API_URL` = `https://cms-api.onrender.com` (your Render URL)
5. Click **Deploy**. Your website is live, e.g. `https://client-management.vercel.app` 🎉
6. (Optional) In Render, set `CORS_ORIGINS` to your Vercel URL.

**Using Netlify instead:** base directory `app`, build command `npx expo export -p web`, publish directory `app/dist`. The `public/_redirects` file is already included.

---

## 🤖 5. Building the Android APK (EAS Build, free)

The APK is built in Expo's cloud. You do not need Android Studio.

```bash
cd app
npm install -g eas-cli          # or prefix each command with: npx eas-cli@latest
eas login                       # free account at expo.dev
eas init                        # links the project (adds a projectId to app.json)
```

1. Open `app/eas.json` and put your Render URL in both `EXPO_PUBLIC_API_URL` entries.
2. In `app/app.json`, change `android.package` and `ios.bundleIdentifier` to your own unique name, e.g. `com.imran.clientmanagement`.
3. Build the APK:
   ```bash
   eas build -p android --profile preview
   ```
4. After 10–20 minutes you get a **download link / QR code** in the terminal and on expo.dev. Open it on your phone and install the APK (allow "Install unknown apps" in Settings).

**For the Play Store:** `eas build -p android --profile production` (creates an AAB file), then `eas submit -p android`.

### 🔔 Push notifications on the phone
After `eas init`, the app sends its push token to the server automatically, so appointment reminders reach the phone even when the app is closed.
(For Android push, add an **FCM V1** key under Credentials in the Expo dashboard: https://docs.expo.dev/push-notifications/fcm-credentials/)

---

## 🍎 6. iOS (iPhone)

- You need an Apple Developer account ($99/year).
- `eas build -p ios --profile production` → `eas submit -p ios` (App Store / TestFlight).
- Without a developer account, use the **website** on iPhone. In Safari, tap Share → **Add to Home Screen** and it looks like an app.

---

## 🔧 Useful notes

- **New admin:** use "Register" on the login screen. Each admin only sees their own clients.
- **Photo size limit:** 8MB per photo. The mobile app compresses photos automatically.
- **Photos in the PDF:** JPG and PNG photos appear in the PDF. Other formats are included in their original form in the ZIP folder.
- **WhatsApp link:** valid for 7 days. Share again after that for a fresh link.
- **Changing reminder days:** Notifications screen → Auto Reminder Settings.
- **Backups:** MongoDB Atlas → your cluster → Backup, or use `mongodump`.

## 🧰 Tech stack
Expo SDK 58 · React Native 0.88 · React Navigation 7 · expo-linear-gradient · expo-image-picker · expo-notifications · expo-file-system · expo-sharing
Node 22 · Express 5 · Mongoose 9 · GridFS · JWT · bcrypt · PDFKit · Archiver · node-cron · Nodemailer
