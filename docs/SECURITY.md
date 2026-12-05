# Security

## What is in place

| Area | Measure |
|---|---|
| Passwords | Argon2id hashing. Strong password rules (12+ characters, mixed case, number, symbol). |
| Sessions | Random token in an HttpOnly, SameSite=Lax cookie (Secure in production). Only a SHA-256 hash is stored. 8 hour lifetime. Revoked on sign-out and password change. |
| Admin sign-in | Separate hidden address, staff roles only, identical error for wrong and unknown emails, 5 failures lock the account for 15 minutes, IP rate limit on top. |
| Permissions | Role permissions checked on the server for every admin endpoint. The interface only hides buttons for convenience. |
| CSRF | State-changing requests must come from an allowed origin and carry the session's CSRF token. |
| Input | Every request validated with Zod. HTML stripped from text. Prisma prevents SQL injection. React escapes output. Emails escape user text. |
| Spam | Cloudflare Turnstile, a hidden honeypot field, per-IP form limits and per-email daily limits. |
| Uploads | Allow-listed types, size limits, real file content checked (not just the name), random file names, stored on Cloudinary, never on the server disk. Media kits are private and only staff get signed links. |
| Privacy | Raw IP addresses are never stored (salted hashes only). Public APIs return fixed lists of safe fields. Unverified audience numbers are never shown. Private notes never leave the admin API. |
| Transport | HTTPS everywhere (Render and Vercel certificates). Secure headers (Helmet on the API, headers in next.config.js). CORS limited to the website. |
| Audit | Important actions are written to the activity log. |
| Secrets | Only in environment variables. `.env` files are ignored by Git. `.env.example` holds placeholders only. |

## Known limits

- Signed media-kit links do not expire. Anyone who has the link can open the file. Share links only with staff.
- There is no two-factor sign-in for admins yet. Use long unique passwords in a password manager.
- Passwords reset for admins only through the Super Admin or a developer. Self-service reset and email verification belong to Phase 2, with the portals.
- Analytics consent is a simple accept or decline banner. A lawyer should confirm it fits the Cookie Policy and applicable law.

## Keep it secure

- Use a different secret for production than for development. Never reuse values from chats or documents.
- Give each team member their own admin account with the smallest role they need. Suspend accounts when people leave.
- Run `npm audit` in `backend` and `frontend` regularly and update dependencies. Re-run the tests after updating.
- Keep `IP_DEBUG=false`. Keep the database's access control closed.
- Rotate the Cloudinary, Resend and Turnstile secrets if anyone with access leaves.
- If a secret is ever committed to Git, treat it as leaked: replace it, do not just delete the file.

## Data protection

The Privacy Policy and the data deletion request process must be completed with a lawyer, including India's Digital Personal Data Protection rules and the rules of other countries where campaigns run. Personal data is stored in the database and in Cloudinary (media kits and photos). A deletion request means removing both.