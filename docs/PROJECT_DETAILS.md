# MyWallet – Project Details

26 Nov 2026

## Overview

MyWallet is a money management web app that turns your monthly budget into a daily spending limit and shows, live, how much of today's money is left.

- **Problem:** people earn a fixed salary but lose track of small daily spends (coffee, Blinkit, Zepto, Swiggy, random UPI and Amazon orders) and can't see where the money went.
- **Core idea:** every morning the app shows today's budget, subtracts each expense through the day, and sends a summary at night.
- **Standout feature:** speak your expenses to an AI ("Spent 250 on coffee and 600 on Blinkit") and it records them for you.
- **Data entry:** budget and autopays are entered manually. Expenses are added by voice or quick manual entry.

## Login and sign-up

Email + OTP, or Google (skips the OTP). New users see the setup popups once; returning users land on the dashboard.

## First-time setup

1. **Monthly budget** – this month's income or budget, e.g. ₹1,00,000.
2. **Autopays** – scheduled bills (name, amount, date, category: rent, EMI, Netflix, SIP…).
3. **Savings goal** – e.g. ₹20,000.

All three can be changed later in Account.

## Daily budget logic

```
Daily budget = (Income − Autopays − Savings goal) ÷ Days in month
(₹1,00,000 − ₹25,000 − ₹20,000) ÷ 30 = ₹1,833 per day
```

- **Live balance:** each expense is subtracted from today's budget as it is added.
- **Carry-forward:** unspent money is added to tomorrow; overspending reduces it.
- **Status colours:** green under 80% used, yellow from 80%, red over 100%.

## Dashboard

- Top bar: ☰ menu, MyWallet name, month switcher (◀ November 2026 ▶).
- Today card: "Today: ₹1,833 left" with a colour-changing progress ring.
- Today's list of expenses. Mic button (AI voice entry) and "+" (manual entry).

## Bottom menu

| Section | What it shows |
|---|---|
| Records | All expenses and income by day, with add, edit and delete |
| Analysis | Charts and spending insights |
| Categories | Food, Groceries, Shopping, Travel, Bills, Subscriptions, Entertainment, Other + custom |
| Account | Profile, monthly budget, autopays, savings goal, logout |

## AI voice expense entry

1. Speech to text with the Web Speech API (Chrome, en-IN and hi-IN).
2. Backend sends the text to an AI API, which returns each expense as JSON.
3. Confirmation card: "Add these 2 expenses?" with Save and Edit.
4. Expenses are stored and the budget card updates.

```json
[
  {"amount": 250, "category": "Food", "merchant": "Coffee", "payment_mode": "UPI", "date": "2026-11-26"},
  {"amount": 600, "category": "Groceries", "merchant": "Blinkit", "payment_mode": "UPI", "date": "2026-11-26"}
]
```

- Hinglish: "Kal Swiggy pe 500 ka khana mangaya" → ₹500, Food, Swiggy, yesterday.
- Typed fallback: "coffee 250" uses the same parser.
- Offline fallback: number + keyword matching (Swiggy = Food).
- Security: the AI API key stays on the backend.

## Notifications

| When | Example |
|---|---|
| Every morning | "Good morning! Your budget today is ₹1,833" |
| 80% of today's budget used | "Careful, only ₹350 left today" |
| Every night | "Budget ₹1,833, spent ₹4,200. You overspent by ₹2,367" |
| One day before an autopay | "Netflix ₹649 will be debited tomorrow" |

## Analysis

Category pie chart, monthly trend vs daily budget line, budget calendar (green/red days), top money leaks ("Swiggy: ₹6,200 across 14 orders"), budget used vs remaining.

## Tech stack

| Layer | Option A (used) | Option B |
|---|---|---|
| Frontend | React | Flutter |
| Auth | Firebase Auth (Google) + email OTP via Cloud Function | Node.js + Nodemailer, Google OAuth |
| Database | Firestore | MongoDB |
| Backend | Cloud Functions | Node.js + Express |
| Voice | Web Speech API | Web Speech API |
| AI parsing | Claude API | Gemini / OpenAI |
| Charts | Recharts | Chart.js |
| Notifications | Firebase Cloud Messaging | Web Push API |

## Scope

| Version | Includes |
|---|---|
| Mini project | Login, setup popups, daily budget card, manual entry, AI voice entry, category chart |
| Major project | + notifications, full Analysis, carry-forward, savings goals, PDF/Excel export |

**Ideas for later:** ask-your-money questions, AI night summary, receipt scanning, bank SMS / Account Aggregator (Setu, Finvu) tracking, dark mode (already follows system theme).
