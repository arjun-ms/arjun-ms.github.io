# Referral program setup

One-time setup, then the site handles link generation and lookup. You still verify codes and pay fees manually.

## 1. Google Sheet + Apps Script

1. Open the Google Sheet that already receives newsletter signups.
2. Add `apps-script/referrals.gs` to the same Apps Script project.
3. If that project already has `doGet(e)`, merge the `register`, `lookup`, and `visit` cases into it. Do not leave two `doGet` functions.
4. Save, deploy a new version of the web app, keep access set to **Anyone**, and reuse the existing `/exec` URL. `public/script.js` already points to it.
5. On first use the script creates two tabs: `Referrers` and `Engagements`.

### `Referrers` columns

| A | B | C | D | E | F |
|---|---|---|---|---|---|
| Token | Referrer Email | Registered At | Link Visits | Paid Engagements | Current Tier % |

Column E is a formula counting paid rows in `Engagements`; do not type over it. Column F is informational.

### `Engagements` columns

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| Token | Referred Visitor | Contacted At | Engagement | Fee Paid At | Fee Amount | Tier Applied | Notes |

Add one row per paid Engagement after the client payment clears. Set `Fee Amount` to the net amount received. Column E on `Referrers` updates automatically; the tier shown on `/refer` follows it (40 / 45 / 50 at 1 / 3 / 5 paid Engagements).

## 2. Calendly

Add one custom invitee question to `https://calendly.com/arjunms-official/lets-catch-up` and make it the **first** question. Label it `Referral code`. The site appends `?a1=TOKEN` to Calendly links so the code is prefilled. Email links get the code in the message body.

## 3. Daily workflow

1. Referred person messages you on WhatsApp or email with the code.
2. Find the token in `Referrers`. Check: not the Referrer themselves, first code wins, person had not contacted you before.
3. After client payment clears, add an `Engagements` row with net `Fee Amount`.
4. Pay monthly in a batch via UPI, bank, or PayPal. Email the Referrer; no fee status is shown on the site.

Public Apps Script endpoints accept anonymous requests. Validation filters malformed input but does not stop spam; review new rows before paying.
