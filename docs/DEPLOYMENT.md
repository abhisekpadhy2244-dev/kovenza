# Deployment guide

Target setup:

- **Database and API:** Render (paid plans, so nothing sleeps and the database does not expire)
- **Website:** Vercel (Pro, because this is a commercial site) **or** a second Render web service
- **Files:** Cloudinary. **Email:** Resend. **Spam check:** Cloudflare Turnstile.

The browser only ever talks to the website's own address. The website forwards `/api/*` to the backend. That keeps the login cookie first-party and avoids cross-site cookie problems.

## 0. Before you start

- Everything is committed and pushed to GitHub (`git status` is clean, no `.env` files tracked).
- `git ls-files | findstr package-lock` shows a lock file for both `backend` and `frontend`.
- `npm run typecheck` passes in both folders and `npm test` passes in `backend`.
- Accounts created: GitHub, Render, Vercel (or just Render), Cloudinary, Resend, Cloudflare (Turnstile), Google (Analytics, Search Console).
- Ownership: KOVENZA should own these accounts or be admin on them. See HANDOVER.md.

## 1. Cloudinary, Turnstile, Resend

- **Cloudinary:** note cloud name, API key and API secret.
- **Turnstile:** create a widget in the Cloudflare dashboard. Add the hostnames where the site will run (the temporary Vercel or Render address and, later, the real domain). Note the **site key** (public) and **secret key**.
- **Resend:** create an API key. Verify your sending domain once you have the domain (it adds a few DNS records). Until then you can only test with Resend's sandbox sender.

## 2. Database and API on Render

1. Render dashboard, **New, Blueprint**, choose the GitHub repository. Render reads `render.yaml`.
2. Fill in the values it asks for:
   - `FRONTEND_URL`: the website's final address. If you do not have one yet, use a placeholder like `https://example.com` and change it in step 6. It must be a valid https address.
   - `CORS_ORIGINS`: extra allowed addresses, or leave empty.
   - `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAILS`, `BUSINESS_EMAIL`, `WHATSAPP_NUMBER`.
   - `CLOUDINARY_*` and `TURNSTILE_SECRET_KEY` (real values, not the test key).
3. Apply. Render builds the API, runs `prisma migrate deploy` before each start, and checks `/api/health`.
4. Open `https://<your-api>.onrender.com/api/health`. It should show `status: ok`. Then `/api/health/ready` should show `database: up`.

If the build fails with a missing `prisma` or `tsc`, the build command must install dev dependencies: `npm ci --include=dev && npm run build`.

## 3. First-time data and admin (one time)

The live database starts empty. The API cannot create roles, so seed it, then create your Super Admin. Do both from your own computer.

1. In Render, open the database, **Access control**, and add your current public IP. The blueprint blocks outside access by default.
2. Copy the database's **External Database URL** and add `?sslmode=require` at the end if it is not there.
3. In PowerShell, from `backend`:

        $env:DATABASE_URL = 'PASTE_EXTERNAL_URL_HERE'
        npm run db:seed
        npx tsx prisma/refresh-catalog.ts
        $env:INITIAL_ADMIN_NAME = 'Your Name'
        $env:INITIAL_ADMIN_EMAIL = 'you@yourcompany.com'
        $env:INITIAL_ADMIN_PASSWORD = 'a-long-unique-password-with-Upper-lower-1-and-symbol!'
        npm run admin:create
        Remove-Item Env:DATABASE_URL, Env:INITIAL_ADMIN_NAME, Env:INITIAL_ADMIN_EMAIL, Env:INITIAL_ADMIN_PASSWORD

4. Remove your IP from the database's access control again.

You will be forced to change the password at first sign-in. Do not reuse any password that appeared in a chat or document.

## 4. Website

### Option A: Vercel (recommended)

1. **Add New, Project**, import the repository.
2. **Root Directory:** `frontend`. Framework: Next.js (detected). Node 20.
3. Environment variables (Production):
   - `BACKEND_URL`: the API's public address, no trailing slash (needed at build time)
   - `NEXT_PUBLIC_SITE_URL`: the website's address, e.g. `https://www.yourdomain.com`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: the real site key
   - `NEXT_PUBLIC_GA_ID`, `GOOGLE_SITE_VERIFICATION` (when you have them)
   - optional fallbacks: `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_BUSINESS_EMAIL`, `NEXT_PUBLIC_SOCIAL_*`
4. Deploy. Changing any `NEXT_PUBLIC_` value or `BACKEND_URL` later needs a redeploy.

### Option B: a second Render web service

- Type: Web Service. Root directory: `frontend`. Runtime: Node.
- Build: `npm ci --include=dev && npm run build`. Start: `npm start`.
- Plan: paid. Health check path: `/`.
- Same environment variables as above.

## 5. Connect the two

On the backend (Render, **Environment**):

- `FRONTEND_URL` = the website's exact address, for example `https://www.yourdomain.com`
- `CORS_ORIGINS` = other addresses that should work, for example the bare domain or the temporary preview address

Save. Render redeploys. They must match what visitors type in the browser, including `https` and `www`.

## 6. Test on the temporary addresses first

Run through ACCEPTANCE_CHECKLIST.md using the Vercel or Render address. In particular:

- Submit a brand enquiry and a creator application. Check the emails arrive and the records appear in the admin area.
- Sign in at `/admin/login`.
- Upload a profile photo and a media-kit PDF of about 8 to 10 MB. If the large PDF fails on Vercel, tell your developer. The fix is to upload to the API directly.
- The Turnstile box appears and passes.

## 7. Real client IPs (TRUST_PROXY)

Rate limits count visitors by IP. Check the API sees the visitor's real IP, not a proxy's.

1. Set `IP_DEBUG=true` on the backend and redeploy.
2. From your phone on mobile data, open `https://<website>/api/health/ip`. Compare the `ip` shown with your phone's public IP (search "what is my IP").
3. If they differ, change `TRUST_PROXY` (try 2, then 3), redeploy and recheck until it matches.
4. Set `IP_DEBUG=false` and redeploy.

Do not leave `IP_DEBUG` on.

## 8. Custom domain and HTTPS

The domain can be bought anywhere. Whoever manages it needs to add the DNS records the dashboard shows.

**Vercel:** Project, **Settings, Domains**, add `www.yourdomain.com` and `yourdomain.com`. Set the bare domain to redirect to `www`. Add the DNS records Vercel displays (usually a CNAME for `www` and an A record for the bare domain).

**Render (Option B):** the service's **Settings, Custom Domains**, add both names and add the records Render shows.

Notes:

- If DNS is on Cloudflare, set these records to **DNS only** (grey cloud) until the certificate is issued.
- HTTPS certificates are issued automatically once DNS is correct (minutes, sometimes a few hours).
- Always copy the exact record values from the dashboard. They can differ from examples.

## 9. After the domain works

1. Backend: `FRONTEND_URL` and `CORS_ORIGINS` to the real domain. Website: `NEXT_PUBLIC_SITE_URL` to the real domain. Redeploy both.
2. Turnstile: make sure the real hostnames are allowed.
3. Resend: verify the domain, then set `EMAIL_FROM` to `KOVENZA <no-reply@yourdomain.com>`.
4. Google Search Console: add the site, put the verification token in `GOOGLE_SITE_VERIFICATION`, redeploy, verify, then submit `https://www.yourdomain.com/sitemap.xml`.
5. Google Analytics: set `NEXT_PUBLIC_GA_ID`, redeploy, and confirm the cookie banner appears.
6. In the admin area (Website content), enter the real email, WhatsApp number and social links, and the Our Story text.
7. Have a lawyer review the five legal pages, then remove the `noindex` line in `frontend/src/app/(public)/legal/[slug]/page.tsx` and the template notice.
8. Sign in and change the admin password to a new one that has never been shared.

## 10. Going live with ads

- Use paid plans for the API and database so the first visitor never waits for a sleeping service.
- Landing pages should load fast. Images come from Cloudinary already resized.
- Check each landing page on a phone before spending on ads.

## Common problems

| Problem | Likely cause |
|---|---|
| Forms say "Request origin not allowed" | `FRONTEND_URL` or `CORS_ORIGINS` does not match the address in the browser. |
| Admin login works, then drops you back to login | Cookies blocked: check you use https and the same address everywhere. |
| "Spam check failed" | Turnstile site key and secret key are from different widgets, or the hostname is not allowed. |
| Pages show "temporarily unavailable" | `BACKEND_URL` is wrong, or the API is down. Check `/api/health`. |
| Images or media kits fail to upload | Cloudinary values are missing or wrong. |
| Emails not arriving | Resend key, sender domain not verified, or `ADMIN_NOTIFY_EMAILS` empty. Check spam. |
| Everyone shares one rate limit | `TRUST_PROXY` is wrong. See section 7. |