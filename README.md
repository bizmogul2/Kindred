# Kindred — deploy guide

This is a separate app from GrowPath — it needs its own Supabase project, its own GitHub repo, and its own Vercel project. Same overall process as before, with one important change based on what we learned last time: **upload the whole extracted folder at once**, not individual files pasted into GitHub's editor. That avoids the file-mixup problems we hit with GrowPath.

## STEP 1 — Supabase (database + accounts + photo storage)

1. Go to supabase.com → **New project** → name it `kindred` → set a password (save it) → **Create new project**. Wait ~2 minutes.
2. Left sidebar → **SQL Editor** → **New query**.
3. Open `supabase-schema.sql` (in this folder), copy everything, paste it in, click **Run**. You should see "Success."
4. Left sidebar → gear icon → **API Keys**.
5. Copy your **Project URL** and your **Publishable key** (starts `sb_publishable_...`) — or, for fewer surprises, click the **"Legacy anon, service_role API keys"** tab and copy the **anon public** key instead (starts `eyJ...`) — this is the one that gave us zero issues with GrowPath. Save both values somewhere.
6. Also check: Left sidebar → **Authentication** → **Providers** → make sure **Email** is enabled (it usually is by default).

## STEP 2 — GitHub (code storage)

1. Go to github.com → **New repository** → name it `kindred` → **Create repository**.
2. On the empty repo page, click **uploading an existing file**.
3. This time, drag in the **entire extracted folder's contents at once** — select all files and folders in this download and drag them all together in one motion, rather than adding them one at a time. This keeps folder structure (like `src/`) intact.
4. Scroll down, **Commit changes**.
5. Double check afterward: click into the repo, confirm there's a `src` folder containing `App.jsx`, `main.jsx`, `index.css`, and `supabaseClient.js` — if any of these ended up at the root level instead of inside `src`, that's the one thing to fix (open the file, pencil icon, add `src/` to the front of the filename, commit).

## STEP 3 — Vercel (hosting)

1. Go to vercel.com → sign in with GitHub → **Add New** → **Project** → **Import** your `kindred` repo.
2. Expand **Environment Variables**, add two:
   - `VITE_SUPABASE_URL` → your Project URL from Step 1
   - `VITE_SUPABASE_ANON_KEY` → the key you copied in Step 1
3. Click **Deploy**. Wait about a minute.
4. You'll get a live link like `kindred-yourname.vercel.app`.

## What this first version does

- Sign up / sign in with email + password (real accounts this time, not anonymous)
- A 6-step guided profile: basics, profession, one photo, values/outlook, three written prompts, then a review screen styled like an introduction letter
- Saves to your `profiles` table in Supabase, with the photo in Supabase Storage

## What's not built yet (next phases)

- Browsing other profiles with filters
- Matching (mutual likes)
- Messaging + the paywall to unlock it
- Payment integration (Paystack/Flutterwave)

Come back once this part is live and working, and we'll build browsing next.
