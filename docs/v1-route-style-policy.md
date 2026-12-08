# V1 Route Style Policy

## Purpose of the separate route

The portfolio keeps a root production route at `/` and a separate v1 preview route at `/v1/`.

- `/` is served with `public/style.css`.
- `/v1/` is served with `public/v1/style.css` through the layout’s `basePath` (`/v1`) and `extraCss` mechanism.

The separate route exists so the v1 preview can iterate on design or content before it is promoted to the root production route.

## Why changes should not leak backward

The mobile navbar fix was accidentally applied to the root stylesheet (`public/style.css`) while the intended target was the v1 preview (`public/v1/style.css`).

The mistake:

- Root fix applied to `public/style.css`.
- `/v1/` fix not applied.
- Browser verification later confirmed `/v1/` still had the overflowing navbar.

Correction:

- Reverted the mobile fix from the root stylesheet.
- Applied the mobile fix to `/v1/style.css`.
- Verified the `/v1/` mobile navbar no longer overflows.

## Future guidance

- Route-scoped styles should be edited in the stylesheet that the route actually loads:
  - Root: `public/style.css`
  - V1 preview: `public/v1/style.css`
- Do not apply future v1-specific fixes to the root stylesheet without an explicit request.
- If a change is intended to affect both routes, make that intent explicit; otherwise keep route styles separate.
- The shared motion layer is loaded globally from `/motion.css`, so motion/orbit behavior may intentionally apply across routes.

## Related

- Mobile responsive fix for the v1 navbar: see the current fix in `public/v1/style.css` and verification in `public/motion.js` / `public/motion.css` where applicable.
