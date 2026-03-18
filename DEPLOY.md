# Deploy People Like Me to Vercel

## Prerequisites

1. **Vercel Account**: Sign up at https://vercel.com (free tier is fine)
2. **Vercel CLI**: Install with `npm i -g vercel`

## Quick Deploy

```bash
# From the people-like-me-v2 directory
cd ~/.openclaw/workspace/people-like-me-v2

# Login to Vercel (first time only)
vercel login

# Deploy!
vercel --prod
```

## Environment Variables

Set these in the Vercel dashboard (Project Settings → Environment Variables):

| Variable | Value (Production) | Value (Preview) |
|----------|-------------------|-----------------|
| `VITE_API_URL` | `https://your-backend-url.com` | `https://your-staging-backend.com` |

## Backend Setup

Your frontend needs a backend. Options:

### Option A: Fly.io (Recommended)
```bash
cd ~/.openclaw/workspace/plm-backend
fly launch
fly deploy
```

### Option B: Railway
1. Push backend to GitHub
2. Connect Railway to repo
3. Set environment variables

### Option C: Keep local + Ngrok (Testing)
```bash
ngrok http 8000
# Use the https URL as VITE_API_URL
```

## Domain Setup (Optional)

1. Buy domain (Namecheap, Porkbun, etc.)
2. In Vercel: Project → Settings → Domains
3. Add your domain and follow DNS instructions

## What's Deployed

- `/` → Dark themed landing page (NEW DEFAULT)
- `/landing-original` → Original cream landing page
- `/profile` → Profile page (cream theme)
- `/groups` → Groups page (cream theme)
- `/chat` → Chat page (cream theme)
- `/onboarding` → Onboarding (cream theme)
- `/agents` → Agent Bazaar (cream theme)

## Troubleshooting

### CORS Issues
Add to backend:
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Build Errors
```bash
# Clear cache and rebuild
rm -rf node_modules dist
npm install
npm run build
```

## Need Help?

- Vercel Docs: https://vercel.com/docs
- Fly.io Docs: https://fly.io/docs
