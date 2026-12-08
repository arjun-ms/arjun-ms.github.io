# Project Learnings Log

## Mobile navbar fix applied only to v1 preview route
**Category:** Frontend

### Context & Question
I think you have done all the changes in this session on http://localhost:4321/ but I wanted everything on http://localhost:4321/v1/. first check whether I am correct or not

### Answer / Resolution
The fix had been applied to the root stylesheet (public/style.css and src/styles/style.css), while the v1 preview uses public/v1/style.css. The user was correct: the latest mobile navbar fix landed on the old/root route rather than the v1 route. The fix was then reverted from the root stylesheets and applied to public/v1/style.css. Browser verification showed the root navbar still overflowing on mobile and the v1 navbar no longer overflowing after the correction. The decision was documented in docs/v1-route-style-policy.md so future route-scoped style changes use the correct v1 stylesheet.

---

## Pending question: phone/WhatsApp contact icon
**Category:** UX / Contact

**Question:** Should I keep my phone number as a WhatsApp redirect or telephone call redirect link as an icon just after X, LinkedIn, GitHub (a small phone icon), which when pressed either calls me or redirects to WhatsApp chat?

**Status:** Open. Noted 2026-12-03.

