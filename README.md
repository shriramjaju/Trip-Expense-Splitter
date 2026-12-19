# Trip Expense Splitter

A web app for splitting trip expenses between friends. Create a trip, add the friends, log who paid for what, and see who owes whom, with the fewest possible payments. Built for the CodeChef VIT Chennai Web Development Recruitment task, "The Arunachal Trip Expense Splitter".

- **Live app:** https://trip-expense-splitter-ten.vercel.app
- **Video walkthrough (90 seconds):** `PASTE-YOUR-VIDEO-LINK-HERE`
- **Repository:** https://github.com/shriramjaju/Trip-Expense-Splitter

## Features

**Core**
- Create a trip with any number of friends.
- Log an expense: who paid, how much, and who shared it.
  - **Equal split:** divided among every friend on the trip.
  - **Subset split:** divided among the chosen friends only.
- Everything is saved in a PostgreSQL database through backend API routes, so trips survive reloads and open on any device.
- Tag each expense with a category (food, travel, stay, tickets or other). Each gets an icon, and the trip shows a spending breakdown by category.
- Full history of every expense, with delete.
- Balance dashboard: total trip spend, and for each friend what they paid, their actual share, and their net status (gets money back or owes).
- Trip summary: average per person, who paid the most, how much is still to settle, and a settle-up progress bar.
- Responsive layout for laptop and phone.

**Bonus**
- Built with Next.js and React, split into components.
- **Minimum transfers:** the settlement plan uses the fewest payments it can.
- **Itemized restaurant bill:** add items with their own GST rate and assign each to the friends who had it. Tax is charged only to the people who ate that item.
- **Exact paisa math:** all money is stored as integer paise, so no paisa is ever created or lost.
- **Settlement tracker and payment helper:** mark a payment as paid, or open a UPI payment link or QR code for the exact amount.

## Tech stack

| Part | Choice |
| --- | --- |
| Frontend | Next.js (App Router), React, plain CSS |
| Backend | Next.js API routes (Node.js) |
| Database | PostgreSQL on Supabase |
| QR codes | `qrcode.react` |
| Hosting | Vercel |

## How the money works

### 1. Everything is an integer number of paise

₹1 = 100 paise. The app never does arithmetic on decimals like `0.1 + 0.2`. Rupees exist only at the edges: when you type an amount, and when one is shown on screen.

- `parseRupees` reads the typed **text** (digits before and after the dot) instead of using `parseFloat(x) * 100`, because `1.15 * 100` is `114.99999999999999` in JavaScript.
- `formatRupees` turns paise back into text, with Indian digit grouping (`₹1,10,000`).

### 2. Equal and subset split (`splitEqually`)

```
base  = floor(total / n)
extra = total - base * n          (always between 0 and n - 1)
first `extra` people pay base + 1, everyone else pays base
```

Example: ₹100 among 3 people is 10000 paise.
`base = 3333`, `extra = 1`, so the shares are **₹33.34, ₹33.33, ₹33.33**. They add up to exactly ₹100.00.

A subset split uses the same function, but only on the chosen friends.

### 3. Itemized bill with GST (`itemTotal`)

GST is stored in basis points (5% = 500, 2.5% = 250), so tax stays an integer:

```
tax   = round(price * gstBps / 10000)     (rounded half up)
total = price + tax
```

Each item is split (with `splitEqually`) among only the friends who had it, so each person pays the tax on what they actually ate. A person's share of the bill is the sum of their parts of every item.

### 4. Balances

For every friend, across all expenses:

```
paid  = what they paid out of pocket
share = what they actually owe
net   = paid - share            positive: gets money back, negative: owes
```

When a repayment is recorded, the balance is adjusted:

```
balance = net + (money they have sent) - (money they have received)
```

The settlement plan is built from `balance`. So after "Mark as paid", the plan shrinks.

### 5. Minimum transfers (`minimumTransfers`)

Input is each person's balance; the balances always add up to zero. The algorithm is greedy: the person who owes the most pays the person owed the most, as much as possible. Each payment fully clears at least one person, so a group of k people needs at most k - 1 payments.

Known limit: greedy is not always the absolute minimum. For some unusual groups of balances, splitting them into separate zero-sum groups can save a payment. For the trip sizes this app targets it is the standard, easy-to-explain choice.

### Worked example: the Arunachal trip

| Expense | Paid by | Total | Split |
| --- | --- | --- | --- |
| Tawang momos | Aarav | ₹400 | Equal, 4 friends |
| Sumo cab | Bhavya | ₹900 | Subset: Bhavya, Charan, Diya |
| Bomdila restaurant | Charan | ₹1,110 | Itemized, with GST |

Total spend is **₹2,410**. Net balances: Aarav **+₹88**, Bhavya **+₹288**, Charan **+₹498**, Diya **−₹874**.
Settlement plan, 3 payments: Diya pays Charan ₹498, Diya pays Bhavya ₹288, Diya pays Aarav ₹88.

Run `node worked-example.mjs` to see this printed from the real math functions.

## Database schema

Money columns are integer paise. All tables use UUID primary keys.

| Table | Columns | Notes |
| --- | --- | --- |
| `trips` | `id`, `name`, `created_at` | One row per trip. |
| `members` | `id`, `seq`, `trip_id`, `name`, `upi_id`, `created_at` | `seq` keeps a stable display order. Names are unique per trip, case-insensitive. `upi_id` is optional. |
| `expenses` | `id`, `seq`, `trip_id`, `title`, `category`, `paid_by`, `split_type`, `total_paise`, `shares`, `items`, `created_at` | `category` is `food`, `travel`, `stay`, `tickets` or `other` (default `other`), enforced by a check constraint. `split_type` is `equal`, `subset` or `itemized`. `shares` is JSON, `{ memberId: paise }`, and adds up to `total_paise`. `items` is JSON and only used by itemized bills. |
| `settlements` | `id`, `seq`, `trip_id`, `from_member`, `to_member`, `amount_paise`, `created_at` | A repayment already made. `from_member` and `to_member` must differ. `amount_paise` must be above zero. |

Design decisions:
- **`shares` is stored, not recomputed.** History never changes if friends are added to the trip later.
- **Deleting a trip deletes its members, expenses and settlements** (`on delete cascade`).
- **The full schema is in [`supabase/schema.sql`](supabase/schema.sql).**

## API

All routes are in `app/api`. The browser never talks to the database directly.

| Method | Route | What it does |
| --- | --- | --- |
| `POST` | `/api/trips` | Create a trip with its friends. |
| `GET` | `/api/trips/:id` | Get a trip with members, expenses and settlements. |
| `POST` | `/api/trips/:id/expenses` | Add an expense. |
| `DELETE` | `/api/trips/:id/expenses/:expenseId` | Delete an expense. |
| `POST` | `/api/trips/:id/settlements` | Record a repayment ("Mark as paid"). |
| `PATCH` | `/api/trips/:id/members/:memberId` | Save a friend's UPI ID. |

**The server validates the category** against the fixed list and rejects anything else.

**The server recomputes every share.** The browser sends only the raw inputs (who paid, amount, who took part, items); the API runs the same split functions and stores the result. A tampered request cannot store wrong shares.

## Edge cases handled

- **Odd splits** (₹100 among 3): the leftover paisa is given out one at a time, so shares always add up to the bill.
- **Shares are checked.** If shares ever fail to add up to the total, the code throws instead of saving a silently wrong balance. Settlement balances are also checked to add up to zero.
- **Decimal input:** amounts are parsed from text, so `1.15` is exactly 115 paise. Invalid amounts (letters, more than two decimals) are rejected, and there is a ceiling of ₹1 crore per bill.
- **The payer need not be a participant.** Someone can pay a bill they did not share; they simply get money back.
- **Itemized bills:** tax is rounded per item, and each item only splits among the friends who had it.
- **Duplicate friend names** in one trip (case-insensitive) are blocked by the database.
- **Partial repayments** are supported; the settlement plan recalculates from what is still owed.
- **Everyone settled:** the app says so instead of showing an empty list.
- **Category breakdown is exact:** the spending bar is drawn from the real paise totals per category. Only the printed percentages are rounded, for display, so they can add up to 99 or 101.
- **Older expenses without a category** show as "Other", because the column defaults to `other`.

## Run it locally

You need Node.js 20 or newer and a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/shriramjaju/Trip-Expense-Splitter.git
cd Trip-Expense-Splitter
npm install
```

1. In Supabase, open **SQL Editor**, paste the contents of `supabase/schema.sql` and run it.
2. Create a file named `.env.local` in the project root:

```
SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-secret-key
```

3. Start the app:

```bash
npm run dev
```

Open http://localhost:3000.

**Keep the secret key private.** It lives only in `.env.local` and in the hosting provider's environment settings. `.env*` is in `.gitignore`, and the key is used only in server-side API routes, never in browser code. Row level security is on for every table with no policies, so the public key cannot read or write anything.

## Deploy

1. Push the repo to GitHub.
2. Import it on [Vercel](https://vercel.com).
3. Add the two environment variables `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Deploy.

## Project structure

```
app/
  page.js                   Home: create a trip
  trip/[id]/                Trip pages: Balances, Add, Settle up, History, UPI
  api/trips/...             Backend API routes
components/                 TripShell, TripSidebar, ExpenseForm, SettlementPlan, CategoryIcon, ...
lib/
  money.js                  Paise parsing, formatting, rounding
  categories.js             Expense categories and per-category totals
  splitter.js               The splitting maths and settlement plan
  upi.js                    UPI payment link builder
  db.js                     Supabase client (server only)
supabase/schema.sql         Database schema
worked-example.mjs          Prints the Arunachal worked example
```

## Notes

- Trips are shared by link: anyone with a trip's link can view and edit it. There is no login, which keeps it simple for a group of friends. Supabase Auth could be added later.
- The UPI link (`upi://pay?...`) opens a UPI app on a phone. On a laptop, use the QR code.