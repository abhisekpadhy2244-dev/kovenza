# Acceptance checklist

Based on section 18 of the project brief. Tick each item on the live (or preview) website before launch.

## Pages and design

- [ ] Home, About, Services, Creators, Our Work, Industries, Contact, Login, Become a Creator and Brand Enquiry all open with no 404
- [ ] The five legal pages open and show the template notice
- [ ] Header, mobile menu, footer and the floating WhatsApp button work (the button only shows when a number is set)
- [ ] Looks right on a phone, a tablet, a laptop and a large screen
- [ ] The official colours are used consistently. Purple is for actions and highlights. #C5B8FF is never used for text.
- [ ] Dark-section buttons turn light purple with navy text on hover
- [ ] The hero uses the exact headline and text from the brief
- [ ] The homepage hides the creator and case-study sections when there are no real records

## Forms

- [ ] A brand enquiry saves, shows an ENQ reference, emails the team and emails the brand
- [ ] The budget range is the only optional field
- [ ] A creator application saves, shows an APP reference, emails the team and the creator
- [ ] The notice "Applying does not guarantee acceptance, paid opportunities, exclusive representation or a management agreement" sits above the Submit button
- [ ] A PDF media kit uploads (test with a large file), and a non-PDF is refused
- [ ] Spam protection works (Turnstile appears and passes)
- [ ] Both forms show clear errors for bad input

## Admin

- [ ] The admin address is not linked anywhere public, and is not in the sitemap
- [ ] Sign-in works, a forced password change works, sign-out works
- [ ] Overview shows brands, applications, approved creators, pending, enquiries, campaigns and recent activity
- [ ] Applications can be approved, rejected, or sent a request for more information, with emails
- [ ] A profile cannot be published without a short introduction
- [ ] Enquiries can be assigned, given a status, a follow-up date and notes, and exported
- [ ] The team can edit homepage text, Our Story, banner, contact details, social links, services, industries, case studies, images and SEO without a developer
- [ ] Each role sees only what it should (check with a Content Manager and a Campaign Manager)

## Privacy and honesty

- [ ] Only approved and published creators appear publicly
- [ ] Unverified audience numbers never appear
- [ ] No page claims clients, partnerships, testimonials, statistics or results that are not real
- [ ] No wording suggests every creator is exclusively represented or managed by KOVENZA
- [ ] Private notes, emails, phone numbers and media kits never appear publicly

## Security and technical

- [ ] The site loads over HTTPS with a valid certificate
- [ ] `/api/health` and `/api/health/ready` are healthy
- [ ] No secrets are in GitHub (`git log` and `.env` files checked)
- [ ] `IP_DEBUG` is false, the database access list is closed
- [ ] TRUST_PROXY verified (DEPLOYMENT.md, section 7)
- [ ] A backup was taken and a restore was practised (BACKUP_RECOVERY.md)
- [ ] `npm test` passes in `backend`, and `npm run typecheck` passes in both folders

## SEO and analytics

- [ ] Each page has its own title and description, canonical link and share preview
- [ ] `/sitemap.xml` lists only public pages, `/robots.txt` blocks `/admin`, `/api/` and `/login`
- [ ] Google Search Console is verified and the sitemap submitted
- [ ] Google Analytics loads only after a visitor accepts the banner
- [ ] Images have alt text and load quickly

## Legal and content

- [ ] A lawyer has reviewed all five legal pages, and the template notice and `noindex` were removed
- [ ] The content in CONTENT_CHECKLIST.md is supplied or the sections are hidden
- [ ] HANDOVER.md is filled in and KOVENZA owns or administers every account