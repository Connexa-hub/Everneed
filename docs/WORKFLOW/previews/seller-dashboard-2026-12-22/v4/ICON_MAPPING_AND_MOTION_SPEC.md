# Seller app v4: icon mapping and motion spec (PREVIEWS ONLY, nothing built)

Draft PR #172. Layouts are unchanged from v3 (Overview A/B/C, navigation 1/2/3, parity checklist, proposed extras). Only icons and motion changed, plus the More-sheet overlap fix.

## 1. Icon source and licence
- Source: `google/material-design-icons`, `symbols/web/<name>/materialsymbolsrounded/` (Material Symbols **Rounded**), fetched on 23 Dec over HTTPS. Paths are unmodified (`viewBox 0 -960 960 960`).
- Licence: **Apache-2.0** (copy in `icons-official/LICENSE-Apache-2.0.txt`). The app's open-source notices need the attribution.
- Files used per icon: `<name>_24px` (wght 400, FILL 0), `_fill1` (FILL 1), `_wght300` (disabled), `_wght600fill1` (pressed). All paths: `icons-official/material-symbols-rounded-paths.json` (54 icons x 4 states).
- **No stand-ins remain.** The v3 hand-drawn icons are gone from every v4 image and video.
- Honest limits:
  - The repo SVGs exist only at optical size 24 and GRAD 0, so those axes are not varied.
  - Outline to filled is a layered crossfade plus scale, not a true path morph (outline and filled paths have different topology). A true FILL-axis morph needs the Material Symbols variable font subset, which I have not fetched or sized.

## 2. Icon states
| State | Rendering |
|---|---|
| Rest | wght 400, FILL 0 |
| Pressed | wght 600 FILL 1 plus 14% state layer and ripple |
| Selected | FILL 1 inside the tonal pill (nav) |
| Disabled | wght 300 at 38% opacity |
| Badge | count pill (error colour, 2 px surface ring), pop animation on change |

Static icon sheet (light and dark): `sheets/v4-sheet-icons-*.png`. Animated: `animated/v4-icons-*.mp4|gif`.

## 3. Mapping: every v3 icon to its Material Symbols name
`where used` lists the preview ids where the icon renders, collected from the rendered DOM (`icons-official/icon_usage.json` has the full lists).

| v3 key | Material Symbols name | notes |
|---|---|---|
| home | `home` | nav Overview |
| box | `inventory_2` | nav Orders, order rows, menus |
| bag | `shopping_bag` | nav Products, product empties |
| chat | `chat_bubble` | nav Inbox, Messages |
| more | `grid_view` | nav More |
| bell | `notifications` | top bar, Notifications |
| plus | `add` | Add product, centre action |
| search | `search` | top bar, search field |
| check | `check` | CTAs, success, checklist |
| alert | `error` | needs-changes, errors |
| up | `keyboard_arrow_up` | pull-tab hint |
| wallet | `account_balance_wallet` | Earnings |
| tag | `sell` | pricing |
| trend | `trending_up` | Growth, earnings history |
| share | `share` | share store |
| edit | `edit` | edit actions |
| back | `arrow_back` | top bar |
| chev | `chevron_right` | list rows |
| x | `close` | decline, close |
| pin | `location_on` | addresses |
| clock | `schedule` | opening hours |
| truck | `local_shipping` | delivery |
| percent | `percent` | promotions |
| layers | `layers` | variants, restock |
| camera | `photo_camera` | photos |
| lock | `lock` | locked cards |
| store | `storefront` | Store, Shop |
| star | `star` | reviews |
| shield | `verified_user` | verification |
| users | `group` | Team |
| bank | `account_balance` | payout |
| qr | `qr_code_2` | share store |
| user | `person` | Account |
| gear | `settings` | Settings |
| crown | `workspace_premium` | Plan |
| receipt | `receipt_long` | orders, receipts |
| img | `image` | image placeholders |

New in v4: `hub` (Hub), `wifi_off` (offline), `search_off` (no results), `person_add` (team), `forum`, `add_box` (quick actions). Per-screen usage is in `icons-official/icon_usage.json`.

## 4. Motion system
Springs follow the Material 3 Expressive motion-physics approach (stiffness and damping ratio). **The token values are from my recollection of the M3 Expressive tokens and were not fetched from the official site; confirm them before build.** Each spring is sampled into a CSS `linear()` easing at load (about 40 points), so no JavaScript runs inside the animation.

| Token | Stiffness | Damping | Settle (computed) | Used for |
|---|---|---|---|---|
| spatial-fast | 800 | 0.6 | 388 ms | nav pill, toggles, press scale |
| spatial (default) | 380 | 0.8 | 450 ms | icon fill pop, list rise, page rise, FAB morph, badge pop, success pop |
| spatial-slow | 200 | 0.8 | 604 ms | sheet settle after drag |
| effects-fast | 3800 | 1 | 204 ms | pill and state-layer opacity |
| effects | 1600 | 1 | 283 ms | icon crossfade |
| effects-slow | 800 | 1 | 371 ms | scrim fade |

| Interaction | Motion | Timing |
|---|---|---|
| Nav selection | pill scaleX .35 to 1 plus opacity; icon outline to filled; label colour | spatial-fast, effects-fast; icon spatial |
| Pull-tab / sheet | finger-follow while dragging (no easing), spring on release, hint chevron flips 180 deg | spatial-slow |
| Centre action (nav 2) | squircle to circle, rotate 90 deg, plus becomes x, scrim fades, quick actions rise 24 px with 50 ms stagger | spatial |
| Press / ripple | scale .95 and radius to 18 px; ripple 480 ms `cubic-bezier(.2,0,0,1)`; state layer 14% | spatial-fast |
| Toggle | thumb moves 20 px and stretches to 30 px wide while moving | spatial-fast |
| Card press | scale .97 | spatial |
| List entry | rise 18 px plus fade, 50 ms stagger, 6 items max | spatial |
| Section change | content rises 18 px plus fade; nav stays mounted | spatial |
| Loading | determinate bar linear 1.9 s, indeterminate 1.2 s, spinner .9 s linear | linear |
| Success | circle scales 0 to 1, check pops 140 ms later | spatial |
| Error | 420 ms horizontal shake, tonal error container | cubic-bezier(.36,.07,.19,.97) |
| Badge count change | pop from scale .4 | spatial |
| Empty states | morphing blob (9 s loop), floating dots (3.4 s), one icon motion per section: hub orbit ring, messages typing dots, orders bob, products swing, money coin drop, store awning, growth drift, team add pulse, account bob, notifications ring, search orbit, offline pulse rings, error shake | ease-in-out loops, transform and opacity only |

### Reduced motion
`prefers-reduced-motion: reduce` (and the `html.rm` switch used for the preview video): all loops stop, springs and transforms drop to 1 ms, ripples are hidden, and selection and state changes become an instant colour or fill change. Final states stay visible (the success check shows). Video: `animated/v4-rm-*.mp4`.

### Performance (Infinix Hot 70 class)
- Almost everything animates `transform` and `opacity` only. Exceptions: the sheet `top` while it settles (one element) and the toggle thumb width.
- Looping empty-state art is 3 to 5 small elements. The build should pause it when off-screen (IntersectionObserver).
- **Not measured on a device.** The videos were recorded in desktop headless Chromium, so frame rate on real low-end hardware is untested. Real-device checks belong to the owner.

### Bundle impact (inline SVG, gzip)
| Scope | gz size |
|---|---|
| Nav only (5 icons, outline and filled) | 0.8 KB |
| The 38 icons rendered in previews, outline and filled | 6.9 KB |
| The 38 with pressed and disabled paths (4 layers) | 27.8 KB |
| All 54 fetched, 4 layers | 39.8 KB |

Recommendation: ship outline and filled only (about 7 KB gz, lazy per seller section) and derive pressed and disabled looks with CSS (opacity, state layer). Keep the 4-layer set out of the build. The motion CSS is roughly 3 KB gz (estimate, not measured). The shopper-app eager budget (225 KB gz) is untouched; seller code stays lazy.

## 5. v3 flaw fixed
The "Everything in your store" More sheet (nav variant 3) drew behind the earnings card text. Cause: the sheet and scrim had no stacking order. Fix: explicit z-order (scrim 4, sheet 5, nav 7). Checked in light and dark (`v4-nav-3-*.webp`).

## 6. Still stand-in, illustrated or untested
- Product images are illustrated samples marked SAMPLE IMAGE (no real photos available).
- Fraunces is the 600 weight only.
- The M3 Expressive spring token numbers are recalled, not fetched.
- True FILL-axis morph, optical size and grade: not used (see section 1).
- Motion verified in headless Chromium only; no Infinix or other real device.
- Videos show scripted taps (a grey finger dot), not live touch.
