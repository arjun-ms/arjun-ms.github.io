# Spec: Mobbin UI Enhancements

## Objective

Upgrade Arjun's portfolio site (arjun-ms-portfolio-2026) from a clean but basic Astro site into a polished, Mobbin-quality personal site. The current site is functional but reads like a first-pass build: flat layouts, no visual hierarchy tricks, no micro-interactions, and several mobile UX gaps. This spec targets the visual and interaction layer only -- no content changes, no new pages, no backend work.

**Who benefits:** Recruiters, hiring managers, and collaborators who land on the portfolio. First impressions matter for someone targeting 10+ LPA backend/AI roles.

**What success looks like:** A visitor should feel "this person cares about craft" within 3 seconds of landing on any page. Every page should feel intentional, not templated.

## Assumptions

```
ASSUMPTIONS I'M MAKING:
1. No new pages or routes -- enhancements to existing Home, Blogs, Projects, About pages only
2. No new npm dependencies -- pure CSS + vanilla JS enhancements (the site uses only astro@5)
3. Dark mode is NOT in scope (can be a future spec)
4. The existing purple (#7C3AED) accent and Lexend/La Belle Aurore fonts stay
5. All images/assets remain unchanged -- no new asset creation needed
6. Newsletter form logic stays untouched -- only the form's visual styling may change
7. Mobile-first responsive fixes are in scope
→ Correct me now or I'll proceed with these.
```

## Tech Stack

- **Framework:** Astro 5.x (static site generator)
- **Styling:** Vanilla CSS (custom properties, no Tailwind)
- **JS:** Vanilla JS (no framework)
- **Fonts:** Lexend (body), La Belle Aurore (logo)
- **Icons:** Font Awesome 6.5

## Commands

```
Build:   pnpm run build
Dev:     pnpm run dev
Preview: pnpm run preview
```

## Project Structure

```
src/
  layouts/Layout.astro    → Shared shell (header, footer, meta)
  pages/
    index.astro           → Home (hero, selected writing, newsletter)
    blogs.astro           → Blog listing with search
    projects.astro        → Project cards
    about.astro           → Profile, skills, experience
  styles/
    style.css             → Global styles
    about.css             → About page styles
public/
  script.js               → Newsletter subscribe logic
  style.css               → Copy of styles (served statically)
  about.css               → Copy of about styles
```

## Enhancement Areas

### 1. Hero Section (Home Page)

**Current state:** Plain heading + tagline + social icons + 2 CTAs stacked vertically. No visual rhythm.

**Enhancements:**
- Add a subtle entrance animation (fade-up on load, staggered for heading/tagline/socials/CTAs)
- Add a thin accent underline or highlight on the name "Arjun M S" on hover
- Increase vertical breathing room between hero sections
- Social icons: add a hover scale + color transition (not just color change)
- CTA buttons: add subtle shadow depth on hover, not just translateY

### 2. Selected Writing Section (Home Page)

**Current state:** Blog cards with title, tag, date, summary. Separated by scribble dividers. Functional but flat.

**Enhancements:**
- Add left border accent on hover (a 3px purple bar slides in from the left on hover)
- Smooth the hover transition for blog titles (currently just color swap)
- Add a subtle background tint on card hover (e.g., faint purple-tinted gray)
- "View all" link: add an arrow animation (arrow slides right on hover)

### 3. Newsletter Section (Home Page)

**Current state:** Basic input + button. No visual weight.

**Enhancements:**
- Wrap in a subtle card/container with a faint background tint
- Add focus glow on the email input (soft purple ring, not just outline)
- Button: match the depth improvements from the CTA buttons
- Success message: add a fade-in animation instead of instant display

### 4. Project Cards (Projects Page)

**Current state:** List of cards with title, tags, description, links. Separated by bottom borders. No hover states beyond title color change.

**Enhancements:**
- Add a card hover lift effect (subtle translateY + shadow)
- Tags: slight scale on hover to indicate interactivity (even if not clickable yet)
- Project links (GitHub, Demo, Live): add icon micro-animation on hover (slight bounce or rotate)
- Add a subtle left accent border (like the blog cards enhancement)

### 5. Blog Listing (Blogs Page)

**Current state:** Search bar + blog cards + archive links. The search bar is functional but visually disconnected.

**Enhancements:**
- Search bar: add focus expansion (slight width increase on focus) with purple border glow
- Blog cards: same hover improvements as the Selected Writing section
- Archive section: add hover underline animation on archive links (underline slides in from left)
- Section headers ("Systems Design...," "Featured Guide," "Earlier Notes"): add a subtle uppercase tracking animation or bottom border fade-in

### 6. About Page

**Current state:** Profile header + bio + skills tags + experience list. Clean but static.

**Enhancements:**
- Profile avatar: add a subtle ring/border on hover (purple ring)
- Skills tags: add a press/active state and smooth hover background transition
- Experience items: add left timeline line (a vertical purple line connecting the bullet markers, giving a timeline feel)
- "Current" badge: add a subtle pulse animation to draw the eye
- Divider: replace `<hr>` with the scribble-line divider used on the home page for consistency

### 7. Global Navigation

**Current state:** Logo + 4 nav links. Active state is color change only.

**Enhancements:**
- Active nav link: add a bottom underline indicator (a 2px purple bar below the active link)
- Nav links: smooth underline-in animation on hover (bar slides in from center)
- Logo hover: add a subtle rotation or bounce on the logo image

### 8. Footer

**Current state:** Just a copyright line. Very minimal.

**Enhancements:**
- Add a scribble-line divider above the footer for visual separation
- Slightly increase padding and add social icon links (reuse the same set from the hero)

### 9. Mobile Responsiveness Fixes

**Current state:** Some basic responsive rules exist but several gaps.

**Enhancements:**
- Fix the search bar width on mobile (currently fixed at 280px, should be 100%)
- Ensure CTA buttons stack properly on small screens
- Project card tags: allow wrapping without overflow
- Navigation: ensure comfortable tap targets (min 44px height)
- Blog cards: adjust padding for thumb-friendly spacing

### 10. Scroll & Page-Level Polish

**Enhancements:**
- Add `scroll-behavior: smooth` to the HTML element
- Add a subtle page-entry animation (content fades up on initial load)
- Ensure consistent spacing between all sections across pages

## Code Style

```css
/* Good: Use CSS custom properties, keep selectors specific, stagger animations */
.hero h1 {
  opacity: 0;
  transform: translateY(12px);
  animation: fadeUp 0.5s ease forwards;
  animation-delay: 0.1s;
}

@keyframes fadeUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Good: Hover states use transitions, not abrupt changes */
.project-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
```

**Conventions:**
- CSS transitions on base state, not on `:hover` (the transition applies both ways)
- Use `var(--accent-color)` everywhere, never hardcode `#7C3AED` in new code
- Animation durations: 0.2s for micro-interactions, 0.4-0.6s for entrance animations
- Use `ease` or `ease-out` for animations, never `linear` for UI elements
- Prefix all new animation keyframes with the component name (e.g., `heroFadeUp`, `cardLift`)

## Testing Strategy

- **Visual:** Manual check on Chrome, Firefox, Safari (desktop + mobile viewport)
- **Responsive:** Test at 320px, 375px, 768px, 1024px, 1440px breakpoints
- **Performance:** No new layout shift (CLS should stay < 0.1). Animations must use `transform` and `opacity` only (GPU-composited properties)
- **A11y:** All hover effects must have equivalent focus states for keyboard users. `prefers-reduced-motion` media query must disable animations for users who opt out.

## Boundaries

- **Always:** Test on mobile viewport before marking done. Run `pnpm run build` to ensure no build errors. Use CSS custom properties for colors.
- **Ask first:** Adding any new npm dependency. Changing the Layout.astro structure. Modifying the newsletter form submission logic.
- **Never:** Remove existing functionality. Change content/copy. Add tracking scripts. Break the existing build.

## Success Criteria

1. Hero section loads with staggered fade-up animation
2. All interactive elements (links, cards, buttons, tags) have smooth hover AND focus states
3. Project and blog cards have hover lift + left accent border
4. Navigation has an active underline indicator
5. About page experience section has a visual timeline connector
6. Mobile viewport (375px) shows no overflow, no cramped tap targets
7. `prefers-reduced-motion` disables all animations gracefully
8. `pnpm run build` passes with zero errors
9. No new npm dependencies added
10. All pages feel visually consistent (same animation timing, same spacing rhythm)

## Open Questions (Resolved)

1. **Footer social links:** Keep it minimal. No social links in footer.
2. **Blog card click area:** Just the title is clickable. No full-card wrapping.
3. **Page transitions:** Yes, use View Transitions API for smooth page-to-page navigation.
4. **Scroll animations:** Yes, elements animate in as you scroll down (Intersection Observer).
