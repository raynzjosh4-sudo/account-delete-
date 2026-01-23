# Deployment Guide

## Prerequisites
- Supabase account with project setup
- Your project credentials in `env.js`

## GitHub Pages Deployment

1. Your site is already in GitHub repository: `raynzjosh4-sudo/account-delete-`
2. Go to **Repository Settings** → **Pages**
3. Select **main branch** as source
4. Your site will be live at: **`https://raynzjosh4-sudo.github.io/account-delete-/`**

## Google OAuth Setup

You need to configure OAuth in TWO places:

### Step 1: Google Cloud Console (Google OAuth Settings)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Find your project and go to **APIs & Services** → **Credentials**
3. Click your OAuth app
4. Add this callback URL under **Authorized redirect URIs**:
   ```
   https://tdyebwcyamsqnnivynuk.supabase.co/auth/v1/callback
   ```
5. Save

### Step 2: Supabase Dashboard (Redirect URLs)

1. Go to **Supabase Dashboard** → Your Project
2. Navigate to **Authentication** → **Providers** → **Google**
3. Add this redirect URL to the **Redirect URLs** list:
   ```
   https://raynzjosh4-sudo.github.io/account-delete-/
   ```
   - Also keep `http://localhost:3000/` for local testing if needed

### Step 2: Configure env.js

Update `env.js` with your Supabase credentials:

```javascript
const CONFIG = {
    SUPABASE_URL: "https://your-project.supabase.co",
    SUPABASE_KEY: "your-anon-key"
};
```

### Step 3: Verify GitHub Pages is Enabled

1. Go to your repository: `https://github.com/raynzjosh4-sudo/account-delete-`
2. Click **Settings** → **Pages**
3. Make sure **Source** is set to **Deploy from a branch** with **main branch** selected
4. Wait a few minutes for GitHub to deploy
5. Your site will be live at: `https://raynzjosh4-sudo.github.io/account-delete-/`

## Summary of URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Your Site** | `https://raynzjosh4-sudo.github.io/account-delete-/` | Where users access the app |
| **Google OAuth Callback** | `https://tdyebwcyamsqnnivynuk.supabase.co/auth/v1/callback` | Registered in Google Cloud Console |
| **Supabase Redirect** | `https://raynzjosh4-sudo.github.io/account-delete-/` | Registered in Supabase Dashboard |

## Your Deployment

Your files are already pushed to GitHub. GitHub Pages will automatically deploy:
- `index.html`
- `login.html`
- `dashboard.html`
- `auth.js`
- `dashboard.js`
- `env.js`
- `style.css`
- `icon/` folder
- `images/` folder

## Features

✅ Google OAuth Login
✅ Email Magic Link Login
✅ Account Deletion with full data cleanup
✅ Beautiful dashboard with business profile support
✅ Responsive mobile design
✅ Deletes from 29+ database tables

## Testing Locally

```bash
# If you have Python 3.x
python -m http.server 3000

# If you have Node.js
npx http-server -p 3000
```

Then visit: `http://localhost:3000/`

## Troubleshooting

### "localhost refused to connect"
- You need to update Supabase redirect URL to your actual domain
- Check that `env.js` has correct Supabase credentials

### OAuth not working
- Verify Google OAuth redirect URLs are configured in Supabase
- Clear browser cache and cookies
- Try incognito/private mode

### "Cannot access 'sbClient' before initialization"
- Clear browser cache completely
- Hard refresh: Ctrl+Shift+Delete (Windows) or Cmd+Shift+Delete (Mac)
- Reload the page

## Database Setup

Create these tables in your Supabase SQL Editor (required):

```sql
-- Minimal required tables for deletion to work
CREATE TABLE public.nexususers (
  id uuid PRIMARY KEY,
  created_at timestamp DEFAULT now(),
  name text,
  email text,
  avatar_url text,
  is_verified boolean DEFAULT false
);

CREATE TABLE public.business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES nexususers(id),
  business_name text NOT NULL,
  follower_count integer DEFAULT 0,
  following_count integer DEFAULT 0,
  average_rating numeric DEFAULT 0.0,
  total_reviews integer DEFAULT 0
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES nexususers(id)
);

CREATE TABLE public.wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES nexususers(id)
);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES nexususers(id)
);

CREATE TABLE public.swap_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES nexususers(id)
);
```

## Support

If you need help:
1. Check the browser console for errors (F12)
2. Verify Supabase credentials in env.js
3. Ensure OAuth redirect URLs are correct in Supabase
