<div align="center">

# MyWallet

**Know exactly what you can spend today.**

MyWallet turns your monthly income into one simple daily spending limit, lets you record expenses just by speaking, and saves money for you automatically.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude-D97757)
![Render](https://img.shields.io/badge/Hosted%20on-Render-46E3B7?logo=render&logoColor=white)

<img src="docs/screenshots/report.png" alt="MyWallet Report page" width="900">

</div>

---

## Contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [Feature walkthrough (with screenshots)](#feature-walkthrough)
4. [How the money works](#how-the-money-works)
5. [How voice entry works](#how-voice-entry-works)
6. [How the guided tour works](#how-the-guided-tour-works)
7. [Architecture](#architecture)
8. [API reference](#api-reference)
9. [Tech stack and tools](#tech-stack-and-tools)
10. [Project structure](#project-structure)
11. [Run it locally](#run-it-locally)
12. [Deploy to Render](#deploy-to-render)
13. [Security notes and limitations](#security-notes-and-limitations)
14. [Roadmap](#roadmap)

---

## The problem

Most people know their **monthly** salary, but they spend money **every day**, in small amounts: a coffee here, an Uber there, a quick Blinkit order. The gap between those two creates three common problems:

- **No daily sense of "how much is OK today?"** A monthly budget of ₹60,000 doesn't tell you whether a ₹900 dinner tonight is fine.
- **Fixed bills hide in the background.** Rent, EMIs, subscriptions and SIPs leave automatically, so the money that *feels* available is more than what really is.
- **Tracking is tedious.** Typing every small expense into a form is the reason most people give up on budgeting apps within a week.
- **Saving is left for "whatever is left at the end of the month"**, which is usually nothing.

## The solution

**MyWallet** is a responsive web app (phone, tablet and desktop) that fixes this with four ideas:

| Idea | What MyWallet does |
|---|---|
| **One number a day** | Your income, minus what autopays will take, is shared out across the days of the month. The home screen shows one big number: *what you can still spend today*. |
| **Autopays counted first** | Rent, EMIs, Netflix, SIPs… are added once and repeat every month. Their cost is spread over their billing cycle, so the daily limit only counts money you can really spend. |
| **Just say it** | Tap the mic and say *"Coffee 250 and Uber 320 yesterday at 9 am by card"*. Speech is turned into text, then into structured expenses (amount, merchant, category, payment method, date and time), which you confirm with one tap. English and Hinglish are supported. |
| **Savings on autopilot** | Unspent money from each day, round-ups on every expense, rounding on the daily budget and any extra income all flow into savings by themselves. |

Around that core, the app includes a calendar of daily budgets, spending analysis with charts, custom categories and payment methods, multi-device sync, light/dark mode and a guided tour for new users.

---

## Feature walkthrough

### 1. Log in and sign up: passwordless, with a one-time code

<img src="docs/screenshots/login.png" alt="Login page" width="900">

- **Log in** and **Sign up** are two tabs on the same screen. Sign up only asks for an **email address**; name and phone are collected later, in setup.
- The email is checked as you type, and common typos are caught: `karan@gmial.com` → *“Did you mean gmail.com?”*
- The app checks whether an account exists, so it can say *“No account found, sign up instead”* or *“An account already exists, log in instead”*.
- After **Log in with OTP** / **Sign up with OTP**, the server creates a **6-digit code (digits 1–9)** and the page shows it (see [Security notes](#security-notes-and-limitations)). Type it into the six boxes; they auto-advance and accept paste.

| Enter email | Enter the code |
|---|---|
| <img src="docs/screenshots/signup-form.png" alt="Sign up form" width="440"> | <img src="docs/screenshots/signup-otp.png" alt="Code shown on screen" width="440"> |

**Behind the scenes:** the code is stored only as a SHA-256 hash, in server memory, for 10 minutes. Users can ask for a new one every 30 seconds and get 5 attempts. A correct code returns a signed **session token** (HMAC-SHA256, valid 30 days) that lets the user read and write only their own data.

### 2. First-time setup (2 steps)

| Step 1 · Budget | Step 2 · Savings |
|---|---|
| <img src="docs/screenshots/setup-budget.png" alt="Setup: budget" width="440"> | <img src="docs/screenshots/setup-savings.png" alt="Setup: savings" width="440"> |

1. **Budget:** name, 10-digit Indian mobile number (validated) and monthly income. A live note shows the daily budget the income will give.
2. **Savings:** a monthly savings goal, with a preview: *“Your daily budget will be ₹2,000”*.

Tapping **Start tracking** opens the app and starts the **guided tour** automatically.

### 3. Guided tour

| Starts automatically after setup | Explains the budget with *your* numbers | Explains how savings grow |
|---|---|---|
| <img src="docs/screenshots/tour-auto.png" alt="Tour welcome" width="290"> | <img src="docs/screenshots/tour-budget.png" alt="Tour: budget maths" width="290"> | <img src="docs/screenshots/tour-savings.png" alt="Tour: savings" width="290"> |

An 11-step walkthrough of the main features, from today's budget and savings to every page. It dims the screen, highlights one part at a time, moves between pages by itself and has **Back / Next / Skip**. It runs once for new users and can be replayed any time from **Menu → Guided Tour** (the sidebar on desktop, the menu button on phones) or from Profile. [How it's built ↓](#how-the-guided-tour-works)

### 4. Report: today's money at a glance

The home page. The month bar (`‹ Oct · November 2026 · Dec ›` plus **Filter** to jump to any month and year) controls every page.

**The Today card** shows:
- **Left to spend today**: today's budget minus what you've spent today.
- **Total budget** for the month, **Base / day** and **Spent today**.
- A **progress ring** with the percentage used. The card turns **green** below 80%, **yellow** from 80%, and **red** once you're over.

**My savings**: tap the piggy-bank button to reveal your total savings; it hides itself again after 5 seconds.

<img src="docs/screenshots/report-savings.png" alt="Savings revealed" width="900">

**Edit budget** (pencil button): change this month's income or savings goal; the daily budget updates instantly.

<img src="docs/screenshots/budget-edit.png" alt="Edit budget dialog" width="900">

### 5. Adding expenses: by voice or by typing

| Speak (or type) naturally | Confirm what was understood |
|---|---|
| <img src="docs/screenshots/voice-speak.png" alt="Voice entry" width="440"> | <img src="docs/screenshots/voice-confirm.png" alt="Confirm parsed expenses" width="440"> |

- Two floating buttons at the bottom right: **Speak** (mic) and **Add by typing** (+).
- Voice supports **English** and **हिंदी / Hinglish** (`Kal shaam 7 baje Swiggy pe 500`).
- Several expenses in one sentence are split apart. Dates and times you say (*yesterday at 9 am*, *on 25th November*, *subah 9 baje*) are picked up; if you don't say one, today and the current time are used.
- Everything can be corrected on the confirm screen (amount, name, category, date, time) before saving. [How it works ↓](#how-voice-entry-works)

**Add / edit entry by typing:** Expense or Income, amount, what it was for, category, payment method, date and time. Category and payment chips scroll sideways on small screens.

<img src="docs/screenshots/add-entry.png" alt="Add entry form" width="900">

### 6. Transactions

<img src="docs/screenshots/transactions.png" alt="Transactions with options menu" width="900">

- Every entry of the month, **grouped by day** (Today, Yesterday, Fri 27 Nov…) with each day's total.
- Each row shows the category icon, name, category, payment method and amount (income in green with `+`).
- **⋮** on any entry → **Edit** or **Delete**. Deleting shows an **Undo** toast.
- **Export** downloads the month as a **CSV** spreadsheet.

### 7. Calendar

| Month view | Tap a day for its details |
|---|---|
| <img src="docs/screenshots/calendar.png" alt="Calendar" width="440"> | <img src="docs/screenshots/calendar-day.png" alt="Calendar day details" width="440"> |

- Every day shows its **Budget**, what's left (**Rest**) and what was **Spent**. Days are **green** (within budget) or **red** (over); today is marked with a purple badge, and a repeat icon marks autopay days.
- Tap a day to see its budget/spent/left summary and the day's expenses.
- Stats on top: **Budget today** and **Spent this month** (with the number of days over budget).
- On phones and tablets the calendar swipes sideways and opens on today.

### 8. Autopays

| Your autopays this month | Add an autopay |
|---|---|
| <img src="docs/screenshots/autopays.png" alt="Autopays" width="440"> | <img src="docs/screenshots/autopay-add.png" alt="Add autopay dialog" width="440"> |

- Stats: **Total this month**, **Already paid**, **Next due** and **Daily budget after autopays**.
- Each autopay shows its charge date, category (`Bills · Monthly`), status (*Paid*, *Due today*, *Tomorrow*, *In 5 days*), how much it costs per day and its end date.
- **Add an Autopay** opens a dialog with **Quick add** presets (Rent, EMI, Netflix, SIP, Electricity), amount, start date, category, an optional end date (or *No end date*), an icon (with a search across thousands of free icons) and a colour.
- **⋮ → Delete** stops an autopay: it still counts until its current cycle ends, then disappears. **Resume** undoes it.

### 9. Analysis

| Category breakdown and daily chart | Month at a glance and budget calendar |
|---|---|
| <img src="docs/screenshots/analysis.png" alt="Analysis" width="440"> | <img src="docs/screenshots/analysis-2.png" alt="Analysis, continued" width="440"> |

- Stats: **Total spent**, **Over-budget days** and **Top category** (with its amount).
- **By category**: a donut chart with the total in the middle and a scrollable list of categories with % and ₹.
- **Daily spending vs budget**: green bars for days within budget, red for days over, and a dashed line for each day's budget.
- **Month at a glance**: how much of the income autopays and spending have used, what's **remaining** this month, the **savings goal** and how much is **saved so far** (with %).

### 10. Categories and Payment Methods

| Categories | Create a category |
|---|---|
| <img src="docs/screenshots/categories.png" alt="Categories" width="440"> | <img src="docs/screenshots/category-add.png" alt="Create category" width="440"> |

- **Categories:** 9 built-in categories (Food & Drink, Shopping, Transportation, Bills, Education, Health, Phone, Subscriptions, Other) with this month's amount, count and share. Create your own with any name, icon and colour; **⋮** to edit or delete (its expenses move to *Other*, with Undo).
- **Payment Methods:** UPI, Cash, Card, Net Banking and Wallet, plus your own (e.g. *HDFC Credit Card*), each with what you spent through it this month.

<img src="docs/screenshots/payment-methods.png" alt="Payment methods" width="900">

### 11. Profile, appearance and menu

<img src="docs/screenshots/profile.png" alt="Profile" width="900">

- Personal details (name, email, phone, profile photo), **Light / Dark** appearance, **Guided Tour**, and **Reset app** (deletes everything and starts fresh, after confirmation).

**Dark mode:**

<img src="docs/screenshots/report-dark.png" alt="Dark mode" width="900">

### 12. Built for phones

<p align="center">
  <img src="docs/screenshots/phone-report.png" alt="Phone: Report" width="200">
  <img src="docs/screenshots/phone-menu.png" alt="Phone: menu" width="200">
  <img src="docs/screenshots/phone-calendar.png" alt="Phone: Calendar" width="200">
  <img src="docs/screenshots/phone-analysis.png" alt="Phone: Analysis" width="200">
</p>

- A **bottom bar** with Report, Calendar, Autopays and Analysis; the **menu button** (top left) holds Categories, Payment Methods, Profile, Guided Tour, appearance and Log out.
- Phone-specific layouts: compact savings button, wider calendar boxes that swipe sideways, a 2-per-row legend, sideways-scrolling chips in forms, and no clock on the greeting.

### 13. Works across devices

Data is saved to MongoDB about 0.6 s after each change and kept in the browser as a backup. When the app comes back into view (and every minute), it checks for changes from other devices. If two devices edited at the same time, the copies are **merged** (nothing is lost; deletions are respected) instead of one overwriting the other.

---

## How the money works

All of this lives in [`client/src/utils/budget.js`](client/src/utils/budget.js) and [`client/src/utils/autopays.js`](client/src/utils/autopays.js).

### The daily budget (Base / day)

```
Base / day = (Monthly income − what autopays cost that day) ÷ days in the month, rounded DOWN
```

Example from the screenshots (November 2026, 30 days):

| | |
|---|---:|
| Monthly income | ₹65,000 |
| − Autopays this month | ₹30,285 |
| = Money to spend | ₹34,715 |
| ÷ 30 days | ₹1,157 / day |
| **Rounded down → Base / day** | **₹1,100** |

- **Autopays are spread over their cycle.** A ₹15,000 rent with a 30-day cycle costs ₹500 on each day of that cycle. An autopay added mid-month only lowers the days from then on, and stops costing anything once it ends, so the daily budget can change during the month.
- **Rounding to a tidy amount:** steps of ₹10 (under ₹1,000/day), ₹100 (under ₹10,000), ₹500 (under ₹1,00,000), else ₹1,000. The part cut off goes to savings.
- **The savings goal is a target**, not a deduction: it's shown as progress, but it doesn't lower the daily budget.
- **Today's card:** *left to spend today* = Base / day − spent today.

### Savings: four automatic sources

| Source | When it's saved | Example |
|---|---|---|
| **Unspent money each day** | When the day ends | Budget ₹1,100, spent ₹800 → ₹300 saved (overspending subtracts) |
| **Round-ups** | Instantly | Pay ₹247 → ₹250 is counted → ₹3 saved |
| **Budget rounding** | When the month starts | ₹1,157/day → ₹1,100/day → ₹57/day saved |
| **Income you add** | On its date | A ₹5,000 bonus goes straight to savings (and raises the month's total budget) |

**My savings** = the sum of all four across every month with a budget, up to today.

---

## How voice entry works

```mermaid
flowchart LR
  A[You speak] --> B["Web Speech API<br/>(browser, en-IN / hi-IN)"]
  B -->|live transcript| C[Text box]
  C --> D{"POST /api/parse-expenses"}
  D -->|"ANTHROPIC_API_KEY set"| E["Claude (Anthropic API)<br/>structured JSON output"]
  D -->|"no key / AI down"| F["Built-in offline parser<br/>(rules + keywords)"]
  E --> G[Confirm screen]
  F --> G
  G -->|Save| H[(Your data)]
```

1. **Speech → text:** the browser's **Web Speech API** (`SpeechRecognition`, via the `useSpeechRecognition` hook) listens in `en-IN` or `hi-IN`, keeps listening through short pauses, and updates the transcript live. Works in Chrome and Edge. Clear error messages cover a blocked microphone, no microphone, Brave (which blocks it) and being offline. You can also just type.
2. **Text → expenses, with AI:** the server sends the text, today's date and the current time to **Claude** using the official `@anthropic-ai/sdk`, with **structured outputs** (a JSON schema). The schema fixes the shape (amount, category from the allowed list, merchant, payment mode, date, 24-hour time), and the instructions cover Indian amounts (`1.5k`), Hinglish (`kal` = yesterday, `parso` = 2 days ago, `shaam 7 baje` = 19:00) and category rules (Swiggy → Food & Drink, Uber → Transportation…).
3. **Text → expenses, offline fallback:** when no AI key is configured (or the AI is unavailable), [`offlineParser.js`](client/src/utils/offlineParser.js) does it in the browser:
   - spoken numbers → digits (*two hundred fifty* → 250), `₹1,200`, `1.5k`, `2 lakh`;
   - **dates and times** are found and removed first by [`whenParser.js`](client/src/utils/whenParser.js) (so *at 3 pm* isn't read as ₹3): *today/aaj, yesterday/kal, parso, 2 days ago, last friday, somvar, 25 November, 25/11, on 20th, 3 pm, 9:30 p.m., 18:45, subah 9 baje, shaam 7 baje*. Dates without a year never land in the future;
   - the sentence is split into one expense per amount (*“coffee 250 and blinkit 600”*);
   - **48 merchant keywords** map to a category and a clean name (Swiggy, Zomato, Blinkit, Uber, Netflix, Jio…), and payment words (*UPI, GPay, card, cash, wallet…*) set the payment method.
4. **Confirm:** you check and edit everything before it's saved. Each saved expense keeps the real amount paid and the rounded-up amount (for round-up savings).

---

## How the guided tour works

Built from scratch in [`client/src/components/tour/AppTour.jsx`](client/src/components/tour/AppTour.jsx), with no tour library.

- **Steps are data:** each step has a route, a list of CSS selectors to highlight (the first visible one wins, so the same step works on phone, tablet and desktop), an icon, a title and text. Two steps render live content: the budget breakdown (computed from the user's real budget and autopays) and the four ways of saving.
- **Spotlight:** one fixed element sits over the highlighted part, and its huge `box-shadow` dims everything else. Moving it between steps animates `top/left/width/height` with CSS transitions, so it glides instead of jumping.
- **Smooth step changes:** on Next, the card fades out (still showing the old text), the tour navigates with React Router if needed, scrolls the target into view, and follows it every animation frame (`requestAnimationFrame`). Once the target hasn't moved for a few frames, the card fades back in, already measured (`ResizeObserver`) and positioned below or above the highlight, lined up with it and kept on screen.
- **Persistence:** a `tourPending` flag in the user's data starts the tour after setup and is cleared on Skip/Finish, so it shows once per account, on any device. **Guided Tour** in the menu sets it again.
- **Keyboard and accessibility:** → / Enter = next, ← = back, Esc = skip; `role="dialog"`, focus moves to the card, and motion is reduced for users who prefer it.

---

## Architecture

```mermaid
flowchart TB
  subgraph Browser["Browser: React 18 + Vite single-page app"]
    UI["Pages: Report, Calendar, Autopays,<br/>Analysis, Categories, Payments, Profile"]
    Ctx["DataContext (app state, budget maths)"]
    Store["storage.js<br/>(save after 0.6 s, merge on conflict,<br/>browser backup)"]
    Speech["Web Speech API"]
    UI --- Ctx --- Store
    UI --- Speech
  end

  subgraph Render["Render web service: Node.js 22 + Express"]
    API["/api routes<br/>(OTP, session, data, AI)"]
    Static["Serves the built website<br/>(client/dist)"]
  end

  Store -- "HTTPS JSON + Bearer session token" --> API
  API -- Mongoose --> DB[("MongoDB Atlas<br/>one document per user")]
  API -- "@anthropic-ai/sdk" --> Claude["Claude API<br/>(optional)"]
  UI -- "icon search" --> Iconify["Iconify API"]
```

**One service, one URL.** On Render, `npm run build` builds the React app and installs the server; `npm start` runs one Express server that serves the website and the API under `/api` on the same domain (no CORS issues, one deploy). Locally, Vite runs the website with hot reload and forwards `/api` to the Express server.

**Data model:** one MongoDB document per user, keyed by email:

```js
{
  _id: "aarav@example.com",
  version: 38,                       // +1 on every save (optimistic locking)
  data: {
    setupDone: true, tourPending: false,
    profile:  { name, email, phone, photo },
    months:   { "2026-11": { income: 65000, savingsGoal: 12000 } },
    expenses: [{ id, type: "expense" | "income", amount, paid, category, merchant,
                 payment_mode, date: "2026-11-29", time: "13:05", createdAt }],
    autopays: [{ id, name, amount, startDate, endDate, date, category, fa, color }],
    endedAutopays: [], customCategories: [], customPaymentMethods: [],
    categoryOverrides: {}, paymentOverrides: {}, deletedIds: []
  }
}
```

**Sync and conflicts:** every save sends the `version` it was based on. If another device saved first, the server answers `409` with the newer copy; the client **merges** the two (lists by `id`, objects key by key, deletions respected) and saves again.

---

## API reference

All routes are served by [`functions/src/dev/server.js`](functions/src/dev/server.js) under `/api` (and without the prefix for local development).

| Method | Route | Auth | What it does |
|---|---|---|---|
| `GET` | `/api/health` | – | Server status and database state: `{ ok, db }` |
| `POST` | `/api/account/exists` | – | `{ email }` → `{ exists }`: used to guide Log in vs Sign up |
| `POST` | `/api/otp/send` | – | `{ email }` → `{ ok, code }`: creates a 6-digit code (10 min, resend after 30 s) |
| `POST` | `/api/otp/verify` | – | `{ email, code }` → `{ token }`: 30-day signed session (5 attempts max) |
| `GET` | `/api/data` | Bearer token | Loads the user's data → `{ data, version }` |
| `PUT` | `/api/data` | Bearer token | `{ data, baseVersion }` → `{ version }`, or `409 CONFLICT` with the newer copy |
| `POST` | `/api/parse-expenses` | – | `{ text, today, now }` → `{ expenses: [...] }` via Claude (`503` if no AI key) |

**External APIs used**

| API | Used for | Where |
|---|---|---|
| **Web Speech API** (built into Chrome/Edge) | Speech → text | [`hooks/useSpeechRecognition.js`](client/src/hooks/useSpeechRecognition.js) |
| **Anthropic Claude API** | Text → structured expenses (optional) | [`functions/src/ai/parseExpenses.js`](functions/src/ai/parseExpenses.js), [`schema.js`](functions/src/ai/schema.js) |
| **MongoDB Atlas** | Storing every user's data | [`functions/src/db/mongo.js`](functions/src/db/mongo.js) |
| **Iconify API** | Searching thousands of free icons (Font Awesome, Material, Tabler, Lucide, Phosphor) for categories and autopays | [`services/iconSearch.js`](client/src/services/iconSearch.js) |
| **Google Fonts** | *Plus Jakarta Sans* (UI) and *Dancing Script* (logo, greeting) | [`client/index.html`](client/index.html) |

---

## Tech stack and tools

| Tool | Version | Where and why |
|---|---|---|
| **React** | 18 | The whole user interface ([`client/src`](client/src)), using hooks and Context for state |
| **Vite** | 5 | Dev server with hot reload, `/api` proxy, production build ([`vite.config.js`](client/vite.config.js)) |
| **React Router** | 6 | Pages and navigation ([`App.jsx`](client/src/App.jsx)); also used by the tour to move between pages |
| **Recharts** | 2 | Donut chart and daily bar/line chart on Analysis ([`pages/Analysis.jsx`](client/src/pages/Analysis.jsx)) |
| **Font Awesome** (solid) | 6 | Category, payment, autopay, savings and empty-state icons |
| **Plain CSS** with custom properties | – | One design system ([`styles/global.css`](client/src/styles/global.css)): light/dark themes, responsive phone/tablet/desktop layouts, animations |
| **Web Speech API** | – | Voice input in English and Hindi/Hinglish |
| **Node.js** | 22 | Server runtime (Render) |
| **Express** | 4 | API and serving the built website ([`server.js`](functions/src/dev/server.js)) |
| **Mongoose** + **MongoDB Atlas** | 8 | User data storage with optimistic versioning ([`mongo.js`](functions/src/db/mongo.js)) |
| **Node `crypto`** | – | SHA-256 code hashing, secure random codes, HMAC-SHA256 session tokens ([`session.js`](functions/src/auth/session.js)) |
| **Anthropic SDK** (`@anthropic-ai/sdk`) | 1.x | Claude with structured outputs for reading spoken expenses |
| **Render** | – | Hosting: one web service for website + API |
| **Git / GitHub** | – | Version control |
| **Puppeteer** (dev tooling) | – | Automated browser runs of the guided tour on phone/tablet/desktop sizes and the screenshots in this README |
| **Claude Code** | – | AI coding assistant used during development |

> The `functions/` folder also contains an earlier **Firebase** version of the backend (`index.js`, Cloud Functions, Firestore rules, scheduled notifications). It isn't used by the Render deployment.

---

## Project structure

```
MyWallet/
├── package.json                  Render: build (client + server) and start scripts
├── client/                       React + Vite website
│   ├── index.html
│   ├── vite.config.js            dev server, /api → localhost:8787 proxy
│   └── src/
│       ├── main.jsx, App.jsx     entry point, routes, login → setup → app
│       ├── pages/                Login, Dashboard (Report), Calendar, Autopays,
│       │                         Analysis, Categories, PaymentMethods, Profile
│       ├── components/
│       │   ├── layout/           AppLayout, Sidebar (bottom bar on phones), TopBar, SideMenu (phone menu)
│       │   ├── dashboard/        TodayCard, MonthBudgetCard, BudgetModal, ExpenseList, ProgressRing
│       │   ├── expense/          VoiceEntryModal, ManualEntryModal, ExpenseForm
│       │   ├── transactions/     Transactions (grouped list, CSV export)
│       │   ├── setup/            SetupWizard, AutopayEditor
│       │   ├── categories/       CategoryForm, EditCategoryModal
│       │   ├── payments/         AddPaymentMethodModal
│       │   ├── tour/             AppTour (guided tour)
│       │   └── common/           Modal, KebabMenu (⋮), Icon, EmptyState, MonthSwitcher, OtpInput…
│       ├── context/              AuthContext, DataContext (state + actions), ToastContext
│       ├── hooks/                useSpeechRecognition, useTheme, useProfile
│       ├── services/             api, authService, storage (sync + merge), expenseParser, iconSearch
│       ├── utils/                budget, autopays, date, offlineParser, whenParser, merge, validate, format
│       ├── constants/            categories, payment methods, merchants, autopay presets, nav
│       └── styles/global.css
├── functions/                    Node.js server
│   ├── src/dev/server.js         Express app: /api routes + serves client/dist
│   ├── src/auth/session.js       signed session tokens
│   ├── src/db/mongo.js           MongoDB model, load/save with versioning
│   ├── src/ai/                   Claude expense parser + JSON schema
│   └── .env.example              settings template
└── docs/screenshots/             images used in this README
```

---

## Run it locally

You will use **two terminal windows**: one for the API server (`functions/`) and one for the website (`client/`). Every command below says which folder it runs in. If a command fails, check the folder first: most problems come from running a command in the wrong one.

```
MyWallet/            ← project root
├── client/          ← the website      (npm run dev)
└── functions/       ← the API server   (npm run mail)
```

### Prerequisites

| You need | Check with | Notes |
|---|---|---|
| **Node.js 22** (comes with npm 10) | `node -v` → `v22.x` | Newer versions also run the app. Only use npm 10 when *changing* `functions/` dependencies, so the lockfile matches Render. |
| **Git** | `git --version` | |
| **MongoDB Atlas** cluster (free tier is fine) | | Optional: without it, data is kept in the browser only. |
| **Chrome** or **Edge** | | Needed for voice input. Typing works in every browser. |
| **Anthropic API key** | | Optional: enables AI reading of spoken expenses. A built-in reader is used otherwise. |

### Step 1: Get the code (once)

```bash
git clone https://github.com/Karan-Roshan/MyWallet.git
cd MyWallet
```

### Step 2: Install everything (once, and after pulling dependency changes)

From the **project root**:

```bash
npm install --prefix functions
npm install --prefix client
```

### Step 3: Create the server settings file (once)

From the **project root**, create `functions/.env` from the template. **Only if it doesn't exist yet**:

```bash
[ -f functions/.env ] && echo "functions/.env already exists: keep it" || cp functions/.env.example functions/.env
```

> ⚠️ **Never run `cp functions/.env.example functions/.env` on its own once you have a `.env`.** It overwrites your real settings with an empty template, and your MongoDB link and session secret are lost.

Open `functions/.env` and fill in:

```bash
# MongoDB Atlas → Connect → Drivers → copy the connection string, put your database user's password in it.
# If the password has special characters (@ : / ? # [ ] %), URL-encode them, or use letters and numbers only.
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=mywallet

# Signs login sessions (at least 32 characters). Generate one and paste it here:
#   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
SESSION_SECRET=<long-random-string>

# Optional: AI reading of spoken expenses
ANTHROPIC_API_KEY=
AI_MODEL=claude-opus-5-5
```

- The SMTP / email settings in the template are **not needed**: login codes are shown on the website.
- In **MongoDB Atlas → Network Access**, add your current IP address (or `0.0.0.0/0` for testing).

### Step 4: Start the API server (Terminal 1)

```bash
cd functions
npm run mail
```

Wait until you see:

```
MyWallet server on http://127.0.0.1:8787
Connected to MongoDB ✔
```

Leave this terminal running.

### Step 5: Start the website (Terminal 2)

Open a **new** terminal window, go to the project root, then:

```bash
cd client
npm run dev
```

Wait until Vite prints `Local: http://localhost:5173/`. Leave this terminal running too.

### Step 6: Use the app

1. Open **http://localhost:5173**.
2. Choose **Sign up**, enter any email address, and tap **Sign up with OTP**.
3. Type the 6-digit code shown on the page.
4. Complete the setup (name, phone, monthly income, autopays, savings goal).

The website forwards every `/api/*` request to the server on port 8787. Phones on the same Wi-Fi can open the *Network* address Vite prints (for example `http://192.168.1.27:5173`).

### Stopping and restarting

- **Stop:** press `Ctrl + C` in each terminal.
- **After changing code in `client/`:** nothing to do. The page reloads by itself.
- **After changing code or `.env` in `functions/`:** stop Terminal 1 with `Ctrl + C`, then run `npm run mail` again.

### Check that it works

From any folder, while both terminals are running:

```bash
curl http://localhost:5173/api/health
# → {"ok":true,"db":"ready"}   ("db" is not "ready" → see "MongoDB is NOT set up" below)
```

### Troubleshooting

| You see | Why | Fix |
|---|---|---|
| `npm error Missing script: "mail"` | You're not in `functions/` (e.g. in the project root or `client/`). | `cd functions`, then `npm run mail`. |
| `npm error Missing script: "dev"` | You're not in `client/`. | Go to the project root, then `cd client` and `npm run dev`. |
| `cd: no such file or directory: client` | You're inside `functions/`; `client/` is next to it, not inside. | `cd ../client` |
| `Error: listen EADDRINUSE … 8787` | The API server is already running (another terminal, or an earlier run). | Use the one that's running, or stop it: `lsof -ti:8787 \| xargs kill`, then start again. |
| `Port 5173 is in use, trying another one…` | The website is already running elsewhere. | Use the address Vite prints, or stop the other one: `lsof -ti:5173 \| xargs kill`. |
| `MongoDB is NOT set up: add MONGODB_URI…` | `functions/.env` is missing or `MONGODB_URI` is empty (for example after copying the template over it). | Fill in `MONGODB_URI` in `functions/.env` (Step 3), then restart the server. |
| `MongoDB connection failed: bad auth` | Wrong database password in `MONGODB_URI`. | Atlas → **Database Access** → check or reset the user's password, update `.env`, restart. |
| `MongoDB connection failed` (timeout) | Your IP isn't allowed in Atlas. | Atlas → **Network Access** → add your IP, restart the server. |
| `SESSION_SECRET is missing or too short` | `SESSION_SECRET` is empty or under 32 characters. | Generate one (Step 3), restart. |
| `npm warn EBADENGINE … required: { node: '20' }` | Only a warning about the Node version. | Safe to ignore. |
| The page shows "Can't reach the server" | Terminal 1 (API server) isn't running. | Start it (Step 4). |
| Voice button does nothing | The browser has no speech support (Firefox, Brave, Safari on some versions). | Use Chrome or Edge, or type the expense. |

### Run it the way Render does (optional)

One server for both the website and the API. From the **project root**:

```bash
npm run build       # installs + builds the website, installs the server
npm start           # website + API on http://127.0.0.1:8787
```

Open **http://127.0.0.1:8787**. Stop any `npm run mail` first, as both use port 8787.

---

## Deploy to Render

1. Push the repository to GitHub.
2. Render → **New → Web Service** → connect the repo.
3. Settings:

   | Setting | Value |
   |---|---|
   | Runtime | Node |
   | Build Command | `npm run build` |
   | Start Command | `npm start` |

4. **Environment variables:** `MONGODB_URI`, `SESSION_SECRET` (required); `MONGODB_DB`, `ANTHROPIC_API_KEY`, `AI_MODEL` (optional). Render sets `PORT` itself.
5. In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0` (Render's free plan has no fixed IP), and use a strong database password.
6. Deploy, then open `https://<your-app>.onrender.com/api/health`.

> On the free plan the service sleeps after 15 minutes without traffic; the first visit afterwards takes ~30–60 s.

---

## Security notes and limitations

- **Login codes are shown on the screen.** This was a deliberate choice for the demo deployment, because Render's free plan blocks outgoing email (SMTP). It means anyone who types an email address can open that account. **Before real users join**, send codes by email (a paid Render plan with SMTP, or an email API) or add Google sign-in, and stop returning the code from `/api/otp/send`.
- Codes are kept in server memory: a server restart clears pending codes (users just request a new one). Running several server instances would need a shared store (e.g. Redis).
- Session tokens are signed with `SESSION_SECRET`; changing it logs everyone out.
- Secrets live only in `functions/.env` (git-ignored) and in Render's environment settings.
- Voice input depends on the browser's Web Speech API: Chrome and Edge (desktop and Android) work; Firefox and Brave don't, but typing always works.

---

## Roadmap

- Email or SMS delivery of login codes, and Google sign-in
- Push notifications: morning budget, evening summary, autopay reminders (an earlier Firebase version of these exists in `functions/src/notifications/`)
- Recurring income and multiple budgets (e.g. personal and household)
- PDF/Excel monthly reports
- Installable app (PWA) with offline entry
- Automated tests for the budget maths and the parsers

---

<div align="center">

Built by **Karan Roshan** · Made with React, Node.js, MongoDB and Claude

</div>
