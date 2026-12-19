# Trip Expense Splitter

Split trip expenses between friends and see the fewest payments that settle everyone up. Built for the CodeChef VIT Chennai Web Development Recruitment task.

- **Live app:** https://trip-expense-splitter-ten.vercel.app
- **Video walkthrough:** `PASTE-YOUR-VIDEO-LINK-HERE`
- **Stack:** Next.js (App Router) and React, Next.js API routes, PostgreSQL on Supabase, `qrcode.react`, hosted on Vercel.

## Features

- Create a trip with any number of friends. Trips are shared by link, with no login.
- Log expenses: equal split, selected friends, or an itemized bill with per-item GST. Each expense has a category (food, travel, stay, tickets, other).
- Balance dashboard: total spend, and for each friend what they paid, their share and their net balance. Also a category breakdown and settle-up progress.
- History of every expense, with delete.
- Settlement plan with the **minimum number of payments**. Mark payments as paid (partial amounts allowed), or pay through a UPI link or QR code.
- Responsive layout for laptop and phone.

## Splitting formulas

All money is an **integer number of paise** (₹1 = 100 paise), so no paisa is ever created or lost.

- **Parsing:** typed amounts are read as text, never `parseFloat(x) * 100` (`1.15 * 100` is `114.99999999999999` in JavaScript). More than two decimals, such as `100.999`, is rejected.
- **Equal and selected-friends split:** `base = floor(total / n)`, `extra = total - base * n`. The first `extra` people pay `base + 1`, the rest pay `base`. Example: ₹100 among 3 is **₹33.34, ₹33.33, ₹33.33**.
- **Itemized bill:** `tax = round(price * gstBps / 10000)` (5% = 500 basis points, rounded half up). Each item splits only among the friends who had it, so tax follows what each person ate. GST must be 0 to 100.
- **Balances:** `net = paid - share` (positive: gets money back, negative: owes). After repayments, `balance = net + sent - received`.
- **Minimum payments:** a group of k people whose balances add up to zero can be settled in k - 1 payments, so `payments = people - number of zero-sum groups`. The app finds the **maximum number of zero-sum groups** with a bitmask dynamic program (exact for up to 14 people with a balance), then settles each group greedily. Beyond 14 people it falls back to plain greedy (biggest debtor pays biggest creditor), which is not always minimal.

Example: Ana ₹8, Ben ₹7, Cal ₹5 owe; Dev is owed ₹12, Esha ₹8. Greedy needs 4 payments. This method finds the groups {Ana, Esha} and {Ben, Cal, Dev}, so it needs 3. It is covered by a test.

## Database schema

Money columns are integer paise. The full SQL is in [`supabase/schema.sql`](supabase/schema.sql).

| Table | Main columns |
| --- | --- |
| `trips` | `id`, `name`, `created_at` |
| `members` | `id`, `trip_id`, `name` (unique per trip, case-insensitive), `upi_id` |
| `expenses` | `id`, `trip_id`, `title`, `category`, `paid_by`, `split_type` (`equal`, `subset`, `itemized`), `total_paise`, `shares` (JSON `{memberId: paise}`, sums to the total), `items` (JSON, itemized only), `created_at` |
| `settlements` | `id`, `trip_id`, `from_member`, `to_member`, `amount_paise` (> 0), `created_at` |

`shares` is stored, not recomputed, so history never changes if the trip changes later. The server recomputes every share from the raw inputs, so a tampered request cannot save wrong numbers.

## Edge cases handled

- Odd splits (₹100 among 3) never lose or create a paisa; shares are checked to add up to the total.
- The payer does not have to share the expense.
- Invalid input (negative or over-100 GST, more than two decimals, empty amount) shows an error in the form and is rejected again by the API. It is never shown as ₹0.
- Partial repayments reduce what is still owed, and the plan recalculates.
- Duplicate friend names in one trip are blocked.
- Newest expenses come first, ordered by the database's `seq` counter even if two are saved in the same moment.
- When everyone is settled, the app says so instead of showing an empty list.

## Run it locally

```bash
git clone https://github.com/shriramjaju/Trip-Expense-Splitter.git
cd Trip-Expense-Splitter
npm install
```

1. In a free [Supabase](https://supabase.com) project, run `supabase/schema.sql` in the SQL Editor.
2. Create `.env.local` in the project root:

```
SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-secret-key
```

3. `npm run dev`, then open http://localhost:3000. Run `npm test` for the tests.

The secret key is used only in server-side API routes and is never committed (`.env*` is git-ignored). Row level security is on with no policies, so the public key cannot read or write anything.

## Notes

- Anyone with a trip's link can view and edit it. A "Your trips" list on the home page remembers trips opened on that device.
- The UPI link (`upi://pay?...`) opens a UPI app on a phone; on a laptop use the QR code.