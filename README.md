# Smart Bookmark App

A real-time, private bookmark manager built with **Next.js 15 (App Router)**, **Supabase**, and **Tailwind CSS**.

## Features

- **Google Authentication**: user-friendly sign-in.
- **Private Bookmarks**: RLS (Row Level Security) ensures data privacy.
- **Real-time Updates**: Changes reflect instantly across tabs/devices.
- **Responsive Design**: Polished UI with dark mode and glassmorphism.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database & Auth**: Supabase
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Animations**: Framer Motion (lists) / CSS (backgrounds)

## Getting Started

### 1. Requirements

- Node.js 18+
- A Supabase Project

### 2. Installation

1. Clone the repo:
   ```bash
   git clone <your-repo-url>
   cd bookmark-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up Environment Variables:
   - Rename `.env.local.example` to `.env.local`.
   - Fill in your Supabase credentials:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=your-project-url
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
     ```

4. Set up Supabase:
   - Follow instructions in `SETUP_INSTRUCTIONS.md` to create tables and enabling Google Auth.

5. Run the development server:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment

Deploy to Vercel:

1. Push code to GitHub.
2. Import project in Vercel.
3. Add Environment Variables in Vercel Project Settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Deploy!

## Challenges & Solutions

### Real-time Sync and React State
**Problem**: Syncing bookmark additions across multiple tabs without manual refresh.
**Solution**: Used Supabase Realtime subscriptions in `useEffect`. The subscription listens for `INSERT`, `UPDATE`, and `DELETE` events on the `bookmarks` table and updates the local React state accordingly. This provides instant feedback even if the action originated from another client.

### Authentication & Server Components
**Problem**: Handling authentication state seamlessly between Server Components and Client Components in Next.js App Router.
**Solution**:
- Used `@supabase/ssr` to handle cookies correctly.
- Implemented `middleware.ts` to refresh sessions.
- Used `createClient` helpers for Server (cookies) and Client (browser) contexts ensuring secure and consistent access.

### Tailwind v4 Configuration
**Problem**: Next.js 15 with Tailwind v4 has a different configuration approach than v3.
**Solution**: utilized the new CSS-first configuration with `@import "tailwindcss";` in `globals.css` and removed the legacy `tailwind.config.ts` complexity effectively.

## Project Structure

- `src/app`: App Router pages and API routes.
- `src/components`: UI components (`BookmarkApp`, `GoogleButton`, etc.).
- `src/utils/supabase`: Supabase storage and client helpers.
- `src/lib`: Utility functions.
