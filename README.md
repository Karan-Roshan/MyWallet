# MyWallet

MyWallet turns your monthly budget into a daily spending limit and shows, live, how much of today's money is left. Speak your expenses ("Spent 250 on coffee and 600 on Blinkit") and the AI records them.

```
Daily budget = (Income − Autopays − Savings goal) ÷ Days in month
(₹1,00,000 − ₹25,000 − ₹20,000) ÷ 30 = ₹1,833 per day
```

## Project structure

```
MyWallet/
├── client/                      React + Vite web app
│   ├── index.html
│   ├── public/                  static assets (favicon)
│   └── src/
│       ├── main.jsx             entry point (router + providers)
│       ├── App.jsx              login → setup → dashboard routing
│       ├── config/firebase.js   Firebase init; demo mode when not configured
│       ├── constants/           default categories, merchant keywords
│       ├── context/             AuthContext, DataContext (app state)
│       ├── hooks/               useSpeechRecognition (Web Speech API)
│       ├── services/            api, auth, storage (Firestore/localStorage), expense parser
│       ├── utils/               budget logic, dates, ₹ formatting, offline parser
│       ├── components/
│       │   ├── layout/          TopBar, BottomNav, SideMenu, AppLayout
│       │   ├── dashboard/       TodayCard, ProgressRing, ExpenseList
│       │   ├── expense/         ExpenseForm, ManualEntryModal, VoiceEntryModal
│       │   ├── setup/           SetupWizard (3 popups), AutopayEditor
│       │   └── common/          Modal, EmptyState
│       ├── pages/               Login, Dashboard, Records, Analysis, Categories, Account
│       └── styles/global.css
├── functions/                   Firebase Cloud Functions (backend)
│   ├── index.js                 Express API: /parse-expenses, /otp/send, /otp/verify
│   └── src/
│       ├── ai/                  Claude expense parser + JSON schema
│       ├── auth/otp.js          email OTP → Firebase custom token
│       ├── notifications/       morning / night / autopay push notifications
│       └── utils/               mailer, server-side budget logic
├── docs/                        project details and architecture
├── firebase.json                hosting + functions + firestore config
├── firestore.rules              users can only access their own data
└── .firebaserc.example
```

## Run it locally (demo mode, no setup needed)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Without Firebase keys the app runs in **demo mode**: data stays in your browser, the email OTP is shown on screen, and "Continue with Google" signs in a demo user. Voice entry works in Chrome; if the backend isn't running, expenses are read by the built-in offline parser.

## Connect Firebase (real login, database and AI)

1. Create a Firebase project. Enable **Authentication → Google**, **Firestore**, and the **Blaze** plan (needed for Cloud Functions).
2. `cp .firebaserc.example .firebaserc` and set your project ID. Replace `your-firebase-project-id` in `client/vite.config.js` too.
3. `cp client/.env.example client/.env` and fill in the web app config.
4. `cp functions/.env.example functions/.env` and add your `ANTHROPIC_API_KEY` and SMTP details for OTP emails.
5. Install and run:
   ```bash
   cd functions && npm install && npm run serve   # emulators
   cd client && npm run dev
   ```
6. Deploy: `cd client && npm run build && cd .. && firebase deploy`

The AI API key is only used inside Cloud Functions and never reaches the browser.

## Store data in MongoDB Atlas

When a user logs in with an **emailed** code, the server gives them a signed session and their data
(profile, budgets, expenses, autopays, categories, payment methods) is saved in MongoDB, one document per user
in the `userdata` collection of the `mywallet` database. A copy is kept in the browser as a fallback.

1. Atlas → **Connect → Drivers** → copy the connection string.
2. In `functions/.env`, set `MONGODB_URI` (with your database user's password in place of `<db_password>`) and a random `SESSION_SECRET`.
3. Atlas → **Network Access** → add your current IP address.
4. `cd functions && npm run mail` should print **Connected to MongoDB ✔**.

## Email login codes (OTP straight to the inbox)

Without this, the app shows the 6-digit code on screen (demo mode). To email it instead:

1. Use a Gmail account for sending. Turn on **2-Step Verification** (myaccount.google.com → Security).
2. Create an **App Password**: https://myaccount.google.com/apppasswords → name it "MyWallet" → copy the 16-character password.
3. `cp functions/.env.example functions/.env` and fill in:
   ```
   SMTP_USER=yourname@gmail.com
   SMTP_PASS=abcdefghijklmnop   # the App Password, no spaces (never your normal password)
   ```
4. Start the mail server next to the app:
   ```bash
   cd functions && npm install && npm run mail     # http://127.0.0.1:8787
   cd client && npm run dev                         # in another terminal
   ```
Codes expire after 10 minutes, allow 5 attempts, and can be re-sent after 30 seconds. They're stored only as a hash.
For testing without sending real email, run `MAIL_TRANSPORT=log npm run mail` and the code is printed in the terminal.

## Google sign-in (real Google account picker)

"Continue with Google" opens Google's own account chooser once you add a free OAuth Client ID.
Until then it shows a clearly labelled demo dialog.

1. Go to https://console.cloud.google.com/ → create (or pick) a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name and your email, save.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → *Web application*.
4. Under **Authorised JavaScript origins** add `http://localhost:5173` and `http://127.0.0.1:5173`
   (and your real domain when you deploy).
5. Copy the Client ID into `client/.env`:
   ```
   VITE_GOOGLE_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
   ```
6. Restart `npm run dev`. Only the user's name, email and profile photo are requested.

If you connect Firebase instead, Google sign-in goes through Firebase Authentication and this ID isn't needed.

## Features

| Feature | Status |
|---|---|
| Email OTP and Google login | ✅ (demo mode + Firebase) |
| First-time setup: budget, autopays, savings goal | ✅ |
| Daily budget card with progress ring, green/yellow/red | ✅ |
| Carry-forward of unspent / overspent money | ✅ |
| Manual entry, edit, delete | ✅ |
| AI voice entry (en-IN, hi-IN, Hinglish) + confirmation card | ✅ |
| Typed fallback and offline keyword parser | ✅ |
| Records, Categories (default + custom), Account | ✅ |
| Analysis: category pie, daily trend, budget calendar, money leaks, month overview | ✅ |
| Scheduled notifications (morning, night, autopay reminder) | Backend written; needs FCM token saved from the client |
| 80% alert, PDF/Excel export, receipt scanning | Planned (see docs) |

## Tech stack

React 18 · Vite · React Router · Recharts · Firebase Auth / Firestore / Cloud Functions / Cloud Messaging · Web Speech API · Claude API (`@anthropic-ai/sdk`) · Nodemailer
