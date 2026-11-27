# Architecture

## Data flow

1. **Login** – `services/authService.js`. Google uses Firebase `signInWithPopup`. Email OTP calls `POST /api/otp/send`; the function stores a SHA-256 hash of the code in `otps/{email}` (10 min expiry, 5 attempts) and emails it. `POST /api/otp/verify` returns a Firebase custom token.
2. **Data** – `services/storage.js` stores one document per user at `users/{uid}` (Firestore) or in `localStorage` (demo mode). `DataContext` loads it on login and saves on every change.
3. **Budget** – `utils/budget.js`. `budgetForDay` = base daily budget + Σ(base − spent) for earlier days of the month (carry-forward).
4. **Voice entry** – `useSpeechRecognition` → `services/expenseParser.js` → `POST /api/parse-expenses` (Claude with a JSON schema) → confirmation card → `addExpenses`. If the API fails, `utils/offlineParser.js` is used.
5. **Notifications** – `functions/src/notifications/scheduled.js` runs on a schedule in Asia/Kolkata time and sends FCM pushes to users with an `fcmToken` field.

## User document

```json
{
  "setupDone": true,
  "fcmToken": "optional",
  "months": { "2026-11": { "income": 100000, "savingsGoal": 20000, "autopays": [{ "id": "…", "name": "Netflix", "amount": 649, "date": 5, "category": "Subscriptions" }] } },
  "expenses": [{ "id": "…", "type": "expense", "amount": 250, "category": "Food", "merchant": "Coffee", "payment_mode": "UPI", "date": "2026-11-26" }],
  "customCategories": []
}
```

If a month has no settings yet, the latest earlier month is used, so budgets roll over automatically.

## Next steps

- **Push notifications**: request permission with `firebase/messaging` `getToken()` in the client and save it as `fcmToken`.
- **80% alert**: add a Firestore `onDocumentWritten('users/{uid}')` trigger that compares today's spend with the budget and sends one push per day.
- **Scaling**: move `expenses` to a `users/{uid}/expenses` sub-collection once a user has thousands of entries (Firestore documents max out at 1 MB).
- **Export**: PDF (jsPDF) and Excel (SheetJS) from the Records page.
