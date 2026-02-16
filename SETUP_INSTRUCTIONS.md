# Setup Instructions

## 1. Supabase Project Setup
1. Go to [Supabase](https://supabase.com/) and create a new project.
2. In the project dashboard, navigate to **Project Settings > API**.
3. Copy the **Project URL** and **anon public key**.

## 2. Environment Variables
Create a file named `.env.local` in the root directory and add the following:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 3. Database Schema
Go to **SQL Editor** in Supabase and run the following script:

```sql
-- Create bookmarks table
create table if not exists bookmarks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  url text not null,
  created_at timestamptz default now() not null
);

-- Enable RLS
alter table bookmarks enable row level security;

-- Policies
create policy "Users can view their own bookmarks"
on bookmarks for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own bookmarks"
on bookmarks for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can delete their own bookmarks"
on bookmarks for delete
to authenticated
using (auth.uid() = user_id);

create policy "Users can update their own bookmarks"
on bookmarks for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Enable Realtime
alter publication supabase_realtime add table bookmarks;
```

## 4. Authentication (Google OAuth)
1. Go to **Authentication > Providers** in Supabase.
2. Enable **Google**.
3. To configure Google OAuth, you need a Google Cloud Project.
   - Go to [Google Cloud Console](https://console.cloud.google.com/).
   - Create a new project.
   - Configure OAuth consent screen (External, User Type).
   - Create OAuth Client ID (Web Application).
   - Add `https://<your-project>.supabase.co/auth/v1/callback` to **Authorized redirect URIs**.
   - Copy client ID and secret to Supabase.
4. Add `http://localhost:3000/auth/callback` to **Redirect URLs** in Supabase Auth settings.

## 5. Run the App
```bash
npm run dev
```
