# Quick Start: Setting Up Security

## Step 1: Create `.env.local` file

If you don't have one, create `.env.local` in your project root:

```bash
touch .env.local
```

## Step 2: Add Environment Variables

Open `.env.local` and add these two lines:

### Generate ADMIN_KEY

Run this in your terminal to generate a secure random key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Or use OpenSSL:
```bash
openssl rand -hex 32
```

Copy the output and add it to `.env.local`:
```bash
ADMIN_KEY=paste-your-generated-key-here
```

### Get SUPABASE_SERVICE_ROLE_KEY

1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to **Settings** → **API**
4. Find the **service_role** key (it's the "secret" one)
5. Click the eye icon 👁️ to reveal it
6. Copy it and add to `.env.local`:

```bash
SUPABASE_SERVICE_ROLE_KEY=paste-your-service-role-key-here
```

### Your `.env.local` should look like:

```bash
# Your existing variables (if any)
NEXT_PUBLIC_SUPABASE_URL=your-existing-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-existing-key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-existing-key

# New security variables
ADMIN_KEY=abc123def456... (your generated key)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (from Supabase dashboard)
```

## Step 3: Restart Your Dev Server

After adding the variables, restart Next.js:

```bash
# Stop your current server (Ctrl+C)
# Then restart:
npm run dev
```

## Step 4: Test It

1. Visit `/admin/add` in your browser
2. You should see a login form
3. Enter the `ADMIN_KEY` value you set
4. You should be logged in and see the add facility form

## Troubleshooting

**"Admin authentication not configured"**
- Make sure `ADMIN_KEY` is in `.env.local` (not `.env`)
- Restart your dev server after adding it

**"Supabase admin client not configured"**
- Make sure `SUPABASE_SERVICE_ROLE_KEY` is correct
- Check that you copied the full key (it's very long)
- Make sure there are no extra spaces or quotes

**Still seeing old behavior?**
- Clear your browser cookies
- Make sure you're using the new admin pages (they should show login forms)

## That's It!

Your admin authentication is now secure. The admin key is no longer exposed in the client code.
