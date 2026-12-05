# Handover

The brief says KOVENZA must own, or have full admin control of, its domain, hosting, business email, analytics, platform data, source code and design files. Fill in this page and keep it up to date. **Do not write passwords here.** Use a password manager.

## Accounts and ownership

| Service | Purpose | Owner / admin | Plan and cost | Renewal |
|---|---|---|---|---|
| Domain registrar | Domain name | | | |
| GitHub | Source code | | | |
| Render | Database and API | | | |
| Vercel or Render | Website | | | |
| Cloudinary | Image and file storage | | | |
| Resend | Email sending | | | |
| Cloudflare | Turnstile spam check (and DNS if used) | | | |
| Google Analytics | Visitor statistics | | | |
| Google Search Console | Search visibility | | | |
| Business email provider | Official email | | | |
| WhatsApp Business | Official number | | | |

List every third-party subscription and licence in writing here.

## Admin accounts

- Each team member gets their own account. Super Admins create them (Super Admin only).
- Roles: **Super Admin** (everything), **Admin** (creators, brands, enquiries, campaigns, content), **Campaign Manager** (campaigns, enquiries, view creators and brands), **Content Manager** (website content, case studies, images, SEO only).
- Confirm this role split with KOVENZA. It follows the brief's suggestion.
- Suspend accounts when someone leaves.

## Daily tasks in the admin area (`/admin/login`)

| Task | Where |
|---|---|
| Check new enquiries, assign, set follow-ups, add notes | Enquiries |
| Export enquiries to a spreadsheet | Enquiries, Export CSV |
| Review creator applications: approve, reject, request more information | Creators, Applications |
| Publish a creator: write the short introduction, check social links, verify audience, then Publish | Creators, Profiles |
| Add real case studies | Case studies (Publish asks you to confirm they are real and verified) |
| Edit homepage text, Our Story, banner, contact details, social links | Website content |
| Edit services and industries text, service images | Services, Industries |
| Change page titles and descriptions for Google | SEO |

Changes on the public site appear within about a minute.

## Rules for content

- Never publish invented clients, testimonials, statistics, partnerships or results.
- Only publish creator profiles you have reviewed and approved.
- Only mark audience numbers verified after checking them.
- Only upload photos and images you have the right to use.
- Never imply creators are exclusively represented or managed by KOVENZA.

## Not built yet (Phase 2 and 3)

Creator Portal and Brand Portal (sign-up, login, profiles, shortlisting, campaign briefs), campaign management screens, creator invitations by email, notifications, reporting, CRM connection, more languages. The database structures for several of these already exist.

## Maintenance

- Monthly: check Render and Vercel dashboards, review the activity log, take a manual database backup (BACKUP_RECOVERY.md).
- Quarterly: update dependencies, run `npm audit`, run the tests, review admin accounts.
- Yearly: renew the domain, review costs, practise a restore.

## Who to contact

| Role | Name | Contact |
|---|---|---|
| Developer | | |
| KOVENZA project owner | | |
| Lawyer (legal pages) | | |

## What was delivered

Source code on GitHub, this documentation, the database structure and seed scripts, the deployment configuration (`render.yaml`), the test suite, and admin access for KOVENZA's Super Admin.