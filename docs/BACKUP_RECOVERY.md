# Backups and recovery

What must be recoverable: the PostgreSQL database (all records) and the files in Cloudinary (photos, case-study images, media kits). The code is in Git.

## 1. Database backups

- Use a paid Render PostgreSQL plan. These include automatic backups, and some plans include point-in-time recovery. Check the plan's retention period in Render and write it in HANDOVER.md.
- In addition, take your own copy before risky changes and once a month, using `pg_dump`.

### Make a manual backup

Allow your IP in the database's access control first (temporarily), then:

    pg_dump "EXTERNAL_DATABASE_URL" --format=custom --file=kovenza-2026-12-01.dump

If you do not have PostgreSQL tools installed, use Docker:

    docker run --rm -v ${PWD}:/backup postgres:16 pg_dump "EXTERNAL_DATABASE_URL" --format=custom --file=/backup/kovenza-2026-12-01.dump

Store the file somewhere private and encrypted that KOVENZA controls (not in Git, not in a public folder). It contains personal data. Remove your IP from the access list afterwards.

### Restore

Never restore over the live database first. Restore into a new empty database, check it, then switch over.

1. Create a new empty database (Render or local).
2. Restore:

        pg_restore --no-owner --dbname="NEW_DATABASE_URL" kovenza-2026-12-01.dump

3. Point a test copy of the API at it, sign in and check enquiries and creators.
4. To go live with it, set the production API's `DATABASE_URL` to the new database and redeploy.

Render's own restore tools can also create a new database from a backup. Use whichever is available on your plan.

## 2. Files

Cloudinary keeps uploaded files. Rely on its durability, and also:

- Keep the original photos and media kits in KOVENZA's own storage where possible.
- The database holds each file's address, so restoring the database restores the references.
- Case-study and service images are public. Media kits are private.

## 3. Practise recovery

At least once before launch, and then twice a year:

1. Take a manual backup.
2. Restore it into a throwaway database.
3. Confirm the admin area shows the expected record counts.
4. Delete the throwaway database.

A backup that has never been restored is not proven.

## 4. If something goes wrong

| Situation | What to do |
|---|---|
| A bad deploy | In Render or Vercel, redeploy the previous successful version. |
| A bad migration | Do not edit it. Restore a backup into a new database or write a corrective migration. |
| Data deleted by mistake | Restore the latest backup into a new database and copy back what is needed. |
| Secret leaked | Replace it in the provider's dashboard, update the environment variable, redeploy, and check the activity log. |
| Site down | Check `/api/health` and `/api/health/ready`, then Render's logs and Vercel's logs. |