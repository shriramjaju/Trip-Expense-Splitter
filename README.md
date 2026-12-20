# Trip Expense Splitter

A simple web app to manage and split expenses when travelling with friends.

I built this project as part of the **CodeChef VIT Chennai Web Development Recruitment Task**. The idea was to make it easier to keep track of shared expenses, calculate everyone's share and figure out who needs to pay whom.

**Live Website:** https://trip-expense-splitter-ten.vercel.app

**Tech Stack:** Next.js, React, PostgreSQL, Supabase and Vercel.

## What can you do with it?

- Create a trip and add friends without needing to sign up.
- Share the trip with others using a link.
- Add expenses and choose how they should be split (equally, between selected members or item-wise).
- Add GST to individual items when splitting a bill.
- Check how much each person has paid and how much they owe.
- View all previous expenses and delete them if needed.
- Get a settlement plan that tries to reduce the number of payments between friends.
- Mark payments as completed, including partial payments.
- Use UPI links or QR codes to make payments.
- Access the app from both mobile phones and laptops.

## How expense splitting works

There were a few things I had to consider while implementing the expense calculations.

### 1. Handling money

JavaScript floating-point calculations can sometimes produce inaccurate results. To avoid this, I store and calculate all amounts in paise instead of rupees.

For example, ₹1 is stored as 100 paise. I also validate the amount before saving it, so values with more than two decimal places are rejected.

### 2. Splitting expenses

For equal splits, the total amount is divided among the selected members. If there is a remainder, the extra paise are distributed one by one.

For example, ₹100 split between 3 people becomes:

- Person 1: ₹33.34
- Person 2: ₹33.33
- Person 3: ₹33.33

The same approach is used for expenses shared by selected members.

### 3. Item-wise splitting and GST

For itemized bills, each person pays only for the items assigned to them. GST is calculated separately for each item and included in the final share.

This is useful when everyone orders different things at a restaurant.

### 4. Settling balances

The app calculates everyone's net balance using the amount they paid and their actual share of the expenses.

It then generates a settlement plan to reduce the number of transactions needed to settle the trip.

I used a bitmask dynamic programming approach to find the maximum number of zero-sum groups for up to 14 members with non-zero balances. For larger groups, the app uses a greedy approach instead.

## Database structure

The project uses Supabase with PostgreSQL.

There are four main tables:

| Table | Purpose |
|---|---|
| `trips` | Stores trip details |
| `members` | Stores the people added to a trip |
| `expenses` | Stores expense details and individual shares |
| `settlements` | Stores payments made between members |

All monetary values are stored as integer paise.

I also store the calculated shares when an expense is created. This prevents older expense records from changing if trip details are modified later.

The database setup is available in `supabase/schema.sql`.

## Edge cases I handled

While working on the project, I also considered situations that could cause incorrect calculations or unexpected behaviour.

- Splitting amounts that don't divide equally.
- Allowing someone to pay for an expense without being part of its split.
- Preventing duplicate member names within a trip.
- Rejecting invalid amounts and GST values.
- Handling partial repayments.
- Updating the settlement plan after a payment.
- Keeping expenses in the correct order, even when they are created at nearly the same time.
- Showing a proper message when everyone has settled their balances.

## Running the project locally

**1. Clone the repository**

```bash
git clone https://github.com/shriramjaju/Trip-Expense-Splitter.git

cd Trip-Expense-Splitter
```

**2. Install dependencies**

```bash
npm install
```

**3. Set up Supabase**

- Create a Supabase project.
- Open its SQL Editor.
- Run the SQL script from `supabase/schema.sql`.

**4. Add environment variables**

Create a `.env.local` file in the root directory:

```env
SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-secret-key
```

Keep the service role key private. It should only be used on the server side.

**5. Start the development server**

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

To run the tests:

```bash
npm test
```

## A few things to know

- Anyone who has a trip link can view and edit that trip.
- The home page remembers previously opened trips on the same device.
- UPI payment links work best on phones with a UPI app installed.
- A QR code is also available for making payments from another device.