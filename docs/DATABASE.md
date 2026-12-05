# Database

PostgreSQL, accessed through Prisma. The schema is `backend/prisma/schema.prisma`. Migrations are in `backend/prisma/migrations` and are committed to Git.

## Main models

| Model | Purpose |
|---|---|
| Role, User | Accounts and roles (Super Admin, Admin, Campaign Manager, Content Manager, Creator, Brand). Permissions live on the role. |
| Session, AuthToken | Server-side sessions (only a hash of the cookie token is stored). Verification, reset and invitation tokens (hashed). |
| CreatorApplication | Everything from the Become a Creator form, status, review message, reviewer. |
| CreatorProfile, SocialAccount | The creator's public profile. Public only when status is APPROVED and isPublished is true. |
| BrandEnquiry | Everything from the Brand Enquiry form, unique enquiry ID, status, assignee, follow-up date. |
| BrandAccount, CampaignBrief, Campaign, CampaignCreator, Deliverable, Shortlist | Phase 2 structures, already in the schema. |
| CaseStudy | Real case studies, draft or published. |
| Service, Industry, CreatorCategory | Editable catalogue. Slugs never change. |
| WebsiteContent, PageSeo, Testimonial | CMS text blocks, SEO overrides, real testimonials only. |
| UploadedAsset | Files stored in Cloudinary: URL, public ID, purpose, alt text. |
| AdminNote | Private staff notes. |
| Notification | Reserved for Phase 2. |
| ActivityLog | Who did what and when, with hashed IPs. |
| DeletionRequest | Reserved for data deletion requests. |

Conventions: money is stored as a decimal with a currency code. Deadlines are stored as timestamps with time zone, plus a time zone name where needed. Content tables have a `locale` or `translations` field so more languages can be added later.

## Seeding

`npm run db:seed` is safe to repeat. It creates roles, the 13 creator categories, 8 services and 10 industries, and never overwrites edits made in the admin area. It creates **no** creators, brands, campaigns, testimonials or results.

## Changing the schema

1. Edit `schema.prisma`.
2. In `backend`: `npx prisma migrate dev --name short_description`.
3. Commit the new folder in `prisma/migrations`.
4. Deploying runs `prisma migrate deploy` automatically before the API starts.

Never edit a migration that has already been applied to the live database. Add a new one.

## Test database

Tests use their own database named `kovenza_test`.

    docker exec kovenza-db psql -U kovenza -d postgres -c "CREATE DATABASE kovenza_test;"

Create `backend/.env.test` (it is not committed):

    NODE_ENV=test
    PORT=4001
    DATABASE_URL=postgresql://kovenza:kovenza_local_dev_only@localhost:5432/kovenza_test?schema=public
    FRONTEND_URL=http://localhost:3000
    CORS_ORIGINS=http://localhost:3000
    SESSION_SECRET=test-only-session-secret-at-least-32-characters
    IP_HASH_SALT=test-only-ip-hash-salt
    EMAIL_PROVIDER=console
    ADMIN_NOTIFY_EMAILS=admin@kovenza-test.example

Leave the Cloudinary and Turnstile values out, so tests never touch real services. Then `npm run test:setup` and `npm test`.

## Looking at data

`npm run db:studio` opens a browser view. Use it carefully on production data, and only through a temporary IP allowance (see DEPLOYMENT.md, step 3).