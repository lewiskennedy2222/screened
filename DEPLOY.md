# How to get SCREENED live — step by step

No coding experience needed. This takes about 30 minutes.

---

## What you'll set up

1. **GitHub** — stores your code online (free)
2. **Supabase** — your database, stores email signups (free)
3. **Vercel** — hosts your website, live on the internet (free)

---

## Step 1 — Install tools on your computer

You need Node.js installed. Go to https://nodejs.org and download the "LTS" version. Install it like any normal app.

To check it worked, open Terminal (Mac) or Command Prompt (Windows) and type:
```
node --version
```
You should see a version number like `v20.x.x`.

---

## Step 2 — Set up Supabase (your database)

1. Go to https://supabase.com and click **Start your project**
2. Sign up with GitHub or email — it's free
3. Click **New project**, give it a name like `screened`
4. Choose a region: **West EU (Ireland)** for London users
5. Set a database password — save it somewhere safe
6. Wait 1–2 minutes for it to spin up

### Create the waitlist table

Once your project is ready:

1. Click **SQL Editor** in the left sidebar
2. Click **New query**
3. Paste this exactly and click **Run**:

```sql
create table waitlist (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  source text default 'landing_page',
  created_at timestamptz default now()
);

-- Only allow inserts from your server, not public reads
alter table waitlist enable row level security;

create policy "Service role only"
  on waitlist
  for all
  using (false)
  with check (false);
```

### Get your API keys

1. Go to **Project Settings** (cog icon) → **API**
2. Copy these three things — you'll need them soon:
   - **Project URL** (looks like `https://abcdef.supabase.co`)
   - **anon public** key (long string under "Project API keys")
   - **service_role** key (click "Reveal" to see it — keep this secret)

---

## Step 3 — Put your code on GitHub

1. Go to https://github.com and create a free account if you don't have one
2. Click the **+** button → **New repository**
3. Name it `screened`, set it to **Private**, click **Create repository**

Now install the code on your computer:

Open Terminal and run these one at a time:
```bash
cd ~/Desktop
git clone [the URL from your GitHub repo]
cd screened
```

Copy all the project files I built into that folder, then:
```bash
npm install
```

This downloads all the code libraries (takes 1–2 minutes).

### Add your secret keys

1. In the screened folder, find the file called `.env.local.example`
2. Make a copy of it and rename the copy to `.env.local`
3. Open `.env.local` in any text editor (Notepad, TextEdit, VS Code)
4. Replace the placeholder values with your actual Supabase keys from Step 2

It should look like:
```
NEXT_PUBLIC_SUPABASE_URL=https://abcdef.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
```

### Test it locally

```bash
npm run dev
```

Open http://localhost:3000 in your browser. You should see the SCREENED landing page.

### Push to GitHub

```bash
git add .
git commit -m "Initial SCREENED landing page"
git push origin main
```

---

## Step 4 — Deploy to Vercel (make it live)

1. Go to https://vercel.com and sign up with your GitHub account
2. Click **Add New → Project**
3. Find your `screened` repo and click **Import**
4. Before clicking Deploy, click **Environment Variables**
5. Add these three variables one by one:
   - `NEXT_PUBLIC_SUPABASE_URL` → your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → your anon key
   - `SUPABASE_SERVICE_ROLE_KEY` → your service role key
6. Click **Deploy**

It takes about 60 seconds. Vercel gives you a free URL like `screened.vercel.app`.

---

## Step 5 — Get a proper domain (optional, ~£10/year)

1. Go to https://namecheap.com or https://domains.google.com
2. Search for `screened.app` or `getscreened.co.uk` etc.
3. Buy it (~£10–15/year)
4. In Vercel, go to your project → **Settings → Domains**
5. Add your domain and follow the DNS instructions

---

## View your signups

Go to your Supabase project → **Table Editor** → click the `waitlist` table.

Every email signup appears here instantly.

You can export them as a CSV from the toolbar.

---

## Costs summary

| Service | Cost |
|---------|------|
| Vercel hosting | Free (up to 100GB bandwidth/month) |
| Supabase database | Free (up to 50,000 rows) |
| Domain (optional) | ~£10/year |
| **Total** | **£0/month** |

You won't pay anything until you have thousands of active users.

---

## What to do after launch

1. Share the link in London cinema communities:
   - r/londoncinos on Reddit
   - Prince Charles Cinema Facebook group
   - BFI membership forums
   - Letterboxd lists and community pages

2. Aim for 300 signups before building the full app

3. If you get 100+ interested people, the idea has legs

4. Come back and we'll build the full check-in app next
