# 🚀 Deployment Guide - MarkIt Bookmark Manager

This guide will walk you through deploying your MarkIt application to Vercel step-by-step.

## Prerequisites Checklist

Before deploying, ensure you have:
- [ ] GitHub account
- [ ] Vercel account (sign up at vercel.com)
- [ ] Supabase project set up and running
- [ ] All code committed to your local Git repository

## Step 1: Prepare Your Code

### 1.1 Check .gitignore

Ensure your `.gitignore` includes:
```
node_modules/
.next/
.env.local
.env
.DS_Store
```

### 1.2 Test Production Build Locally

```bash
npm run build
npm start
```

Visit `http://localhost:3000` and test all features. If everything works, proceed.

## Step 2: Push to GitHub

### 2.1 Initialize Git (if not already done)

```bash
git init
git add .
git commit -m "Initial commit - MarkIt Bookmark Manager"
```

### 2.2 Create GitHub Repository

1. Go to [github.com](https://github.com)
2. Click the "+" icon → "New repository"
3. Name it: `markit-bookmark-manager` (or your preferred name)
4. **Do NOT** initialize with README (you already have one)
5. Click "Create repository"

### 2.3 Push Your Code

```bash
git remote add origin https://github.com/YOUR_USERNAME/markit-bookmark-manager.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

## Step 3: Deploy to Vercel

### 3.1 Sign Up / Log In to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Sign Up" or "Log In"
3. Choose "Continue with GitHub"
4. Authorize Vercel to access your GitHub account

### 3.2 Import Your Project

1. Click "Add New..." → "Project"
2. Find your `markit-bookmark-manager` repository
3. Click "Import"

### 3.3 Configure Project Settings

**Framework Preset**: Next.js (should be auto-detected)

**Root Directory**: `./` (leave as default)

**Build Command**: `npm run build` (default)

**Output Directory**: `.next` (default)

### 3.4 Add Environment Variables

Click "Environment Variables" and add:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |

**Where to find these:**
1. Go to your Supabase project
2. Click "Project Settings" (gear icon)
3. Go to "API" section
4. Copy "Project URL" and "anon public" key

### 3.5 Deploy!

1. Click "Deploy"
2. Wait 2-3 minutes for the build to complete
3. You'll see a success screen with your live URL!

## Step 4: Post-Deployment Configuration

### 4.1 Update Supabase Redirect URLs

1. Go to your Supabase project
2. Navigate to **Authentication** → **URL Configuration**
3. Add your Vercel URL to **Site URL**: `https://your-app.vercel.app`
4. Add to **Redirect URLs**:
   - `https://your-app.vercel.app/auth/callback`
   - `https://your-app.vercel.app`

### 4.2 Test Your Deployment

1. Visit your Vercel URL
2. Test signup/login
3. Add a bookmark
4. Test all features (favorite, archive, delete, search)
5. Test on mobile device

## Step 5: Custom Domain (Optional)

### 5.1 Add Custom Domain in Vercel

1. Go to your project in Vercel
2. Click "Settings" → "Domains"
3. Enter your domain name
4. Follow the DNS configuration instructions

### 5.2 Update Supabase URLs

Don't forget to add your custom domain to Supabase redirect URLs!

## Continuous Deployment

Now, every time you push to GitHub:
```bash
git add .
git commit -m "Your commit message"
git push
```

Vercel will automatically:
1. Detect the push
2. Build your project
3. Deploy the new version
4. Update your live site

## Troubleshooting

### Build Fails

**Error**: "Module not found"
- **Solution**: Run `npm install` locally and commit `package-lock.json`

**Error**: "Environment variable not found"
- **Solution**: Double-check environment variables in Vercel settings

### Authentication Not Working

**Error**: "Invalid redirect URL"
- **Solution**: Add your Vercel URL to Supabase redirect URLs

### Database Connection Issues

**Error**: "Failed to fetch bookmarks"
- **Solution**: Check Supabase credentials in environment variables
- Ensure RLS policies are set up correctly

### Slow Performance

- Enable Vercel Analytics to identify bottlenecks
- Check Supabase query performance
- Optimize images and assets

## Monitoring & Analytics

### Enable Vercel Analytics

1. Go to your project in Vercel
2. Click "Analytics" tab
3. Enable Web Analytics (free)

### Enable Vercel Speed Insights

1. Install package: `npm install @vercel/speed-insights`
2. Add to your app layout
3. Deploy changes

## Updating Your App

### For Small Changes

```bash
# Make your changes
git add .
git commit -m "Fix: description of fix"
git push
```

### For Major Updates

1. Create a new branch: `git checkout -b feature/new-feature`
2. Make changes and test locally
3. Push branch: `git push origin feature/new-feature`
4. Vercel creates a preview deployment
5. Test the preview
6. Merge to main when ready

## Rollback

If something goes wrong:

1. Go to Vercel dashboard
2. Click "Deployments"
3. Find the last working deployment
4. Click "..." → "Promote to Production"

## Cost Considerations

### Free Tier Limits (Vercel)
- ✅ Unlimited deployments
- ✅ 100 GB bandwidth/month
- ✅ Serverless functions
- ✅ Custom domains

### Free Tier Limits (Supabase)
- ✅ 500 MB database
- ✅ 1 GB file storage
- ✅ 50,000 monthly active users
- ✅ 2 GB bandwidth

Both are more than enough for personal projects!

## Next Steps

After successful deployment:

1. ✅ Share your app with friends
2. ✅ Add it to your portfolio
3. ✅ Update README with live demo link
4. ✅ Consider adding more features
5. ✅ Monitor usage and performance

## Support

If you encounter issues:
- Check Vercel deployment logs
- Check Supabase logs
- Review this guide
- Open an issue on GitHub

---

**Congratulations! Your app is now live! 🎉**
