# Seller dashboard previews v2 (Claude A, 22 Dec 2026): Material 3 Expressive, for Lenient's approval

**Images only. No dashboard code exists or will be written until Lenient approves these.** v1 (rejected) was replaced by this set.

- `seller-previews-v2-sample.png`: Overview, Orders, Products; top row light, bottom row dark. Figures and product images are **samples**, marked on the image.
- `seller-previews-v2-empty.png`: the same screens in their real zero states (what a new seller sees). No invented numbers.
- `seller-previews-v2-states.png`: touch and motion stills (icon rest, pressed, active-filled; shape morph circle, squircle, pill, cookie; button press; badge motion rings; pull-tab sheet snaps).
- Full-size 360 x 780 (2x) images: `seller-<screen>-<light|dark>-<sample|empty>.png` and `seller-states-<light|dark>.png`.

## Direction shown
Material 3 Expressive on the owner's concept (dark green and gold on cream): Fraunces headings, pill buttons, large touch targets (48 px and up), asymmetric morphing card shapes, filled active icons with a pill indicator in the bottom bar, a **pull-up sheet** with drag handle and hint on every screen (peek on Overview, order detail on Orders, selection actions on Products), pressed and selected states, badge motion rings.

## Honest notes
- **Icons** are stand-ins drawn for this preview in the Material Symbols Rounded style (outline plus filled active). The build uses the real Material Symbols Rounded paths once their SVG data is available (see M3E plan, phase 2).
- **Product images** are illustrated samples (tote bag, skincare jar, sneaker, ankara fabric), each marked SAMPLE IMAGE. The built app shows real seller photos only.
- **Fraunces** is the real font (600 weight, OFL). Only that one weight was available here.
- Motion is shown as stills. Springs (damping 0.7, stiffness 380) and sheet snaps (25, 60, 95 percent) are the proposed values; reduced motion turns springs off.
- Order status names and action labels will be matched to the existing hub statuses at build time. The tab bar matches what exists: Overview, Orders, Products, Inbox, More (Hub, Disputes, Finance, Earnings, Settings).
- Existing features kept: counters, plan limits, earnings, order flow, product statuses, variants. Added layers only: earnings card, attention sheet, selection actions.

## v3 (22 Dec, PREVIEWS ONLY, not built)
- `PARITY_CHECKLIST.md`: web seller inventory (verified from code on web-portal 2b1ef7b) mapped to preview screens.
- `v3-sheets/`: six contact sheets (rows: light sample, dark sample, light empty, dark empty).
- `v3/`: 114 full-size 360x780 @2x images, `v3-<screen>-<light|dark>-<sample|empty>.png`. Overview variants ov-a/b/c; navigation variants nav-1/2/3; `x-*` are PROPOSED EXTRAS, not in the web portal.
- `v3-generator.html`: static mockup source (`?s=&v=&m=&e=`). Sample figures and images are marked PREVIEW SAMPLE / SAMPLE IMAGE.
- Limits: icons are hand-drawn stand-ins for Material Symbols Rounded (official SVGs unavailable); product images are illustrated samples, not photos; Fraunces 600 only; motion is shown as stills.
- No dashboard code, no S1 packaging, no merge until Lenient approves.

## v4 (23 Dec, ANIMATED PREVIEWS ONLY, not built)
`v4/`: official Material Symbols Rounded icons everywhere (Apache-2.0), full motion system, animated empty states for 13 sections, More-sheet overlap fixed. Layouts unchanged from v3.
- `v4/animated/`: MP4 and GIF, light and dark: `motion` (nav, pull-tab, centre action, controls, list stagger, loading/success/error), `icons` (states), `empties` (13 animated empty screens), `rm` (reduced motion).
- `v4/sheets/`: contact sheets (icons, motion, empties, six section sheets). `v4/stills/`: 140 full-size WebP stills.
- `v4/ICON_MAPPING_AND_MOTION_SPEC.md`: mapping, states, springs, performance, size. `v4/v4-generator.html`: mockup source.
- No code, no S1, no merge until Lenient approves.
