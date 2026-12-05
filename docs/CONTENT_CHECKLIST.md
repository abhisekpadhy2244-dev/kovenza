# What KOVENZA needs to supply

Until an item is supplied, the site shows a clearly marked placeholder or hides the section. Nothing is invented.

| Item | Where it goes | Status |
|---|---|---|
| Our Story text | Admin, Website content, About: Our Story | |
| Official business email | Admin, Website content, Business contact details | |
| Official WhatsApp business number (never a personal number) | Same place. The floating button appears only when set. | |
| Phone and address (optional) | Same place | |
| Social profile links (https://) | Admin, Website content, Social links | |
| Logo files (the site uses a text wordmark until then) | Developer | |
| Licensed editorial photography for services and pages | Admin, Services (image upload) | |
| Review of the service and industry wording | Admin, Services and Industries | |
| Budget ranges and currency for the enquiry form | Developer (backend/src/config/formOptions.ts) | |
| Confirmation of timeline options | Same file | |
| Confirmation of the admin role split | HANDOVER.md | |
| Confirmation of the hover colour on dark sections (#C5B8FF with navy text) | Design review | |
| Lawyer-reviewed Privacy Policy | Legal page text | |
| Lawyer-reviewed Terms and Conditions | Legal page text | |
| Lawyer-reviewed Cookie Policy | Legal page text | |
| Lawyer-reviewed Creator Participation Terms | Legal page text | |
| Lawyer-reviewed Brand Service Terms | Legal page text | |
| Data deletion request process | Privacy Policy and an agreed email address | |
| Real creator profiles and photos (with permission) | Applications, then Creators, Profiles | |
| Real case studies and verified results | Admin, Case studies | |
| Real testimonials (only with permission) | Not built in the admin area yet | |
| Google Analytics ID and Search Console token | Environment variables (DEPLOYMENT.md) | |

Notes:

- The legal pages are templates and are hidden from search engines until reviewed. See the lawyer notes on each page, including ASCI influencer disclosure rules and India's Digital Personal Data Protection rules.
- Case studies and creators appear on the homepage automatically once real published records exist.