# Touch-target offender report (QA-05)

Owner: Claude 9. Measured on `web-portal` @ `385a24d7` with `tools/qa/smoke.mjs` at 360 px (Chromium, Supabase stubbed, stubbed admin and seller sessions). Target: 44 x 44 CSS px for anything tappable (links, buttons, inputs, `role=button`, `role=tab`). The smoke run records the exact elements in `report.json` (`touchDetail`) and fails only when a route's count goes UP.

Claude 9 owns none of the files below, so nothing is edited here. Each fix is a proposal for the owner. Owners are from the File ownership line in `TEAM_BOARD.md`; where a file is not named there, the last-touching agent should confirm.

## Signed-in shells: 2 per route (same two on every shell route)

Routes measured: `/admin`, `/admin/hub`, `/portal`, `/portal/products`, `/portal/orders`.

| Element | Size | Rule | Fix |
|---|---|---|---|
| `a.ax-me` (profile "E" circle in the top bar) | 38 x 38 | `web/assets/css/appshell.css:19` sets `width:38px;height:38px` after the 44 px rule on line 16 | Delete the 38 px override, or keep the 38 px look with a 44 px hit area: `.ax-me{width:44px;height:44px;background:none}` and draw the circle in `.ax-me::before{content:"";position:absolute;inset:3px;border-radius:11px;background:inherit-colour}`. Simplest: `.ax-me{width:44px;height:44px}`. |
| `a.ax-brand` ("Everneed" logo link) | 108 x 28 | `web/assets/css/appshell.css:14` has no minimum height | Add `min-height:44px` (the flex row already centres the content). |

Owner: `appshell.js` is Claude 2; confirm who owns `appshell.css` (same fix, two lines). Fixing both takes every signed-in shell route to 0, so the baseline can drop from 2 to 0 on five routes.

## Auth screens: 5 each on `/sign-in` and `/create-account`

| Element | Size | Rule | Fix |
|---|---|---|---|
| `a.auth-logo` ("Everneed") | 125 x 34 | `web/assets/css/site.css:191` and `:290` (logo image 34 px) | `.auth-logo{min-height:44px}` |
| `button.auth-social-button` Google | 96 x 42 | `site.css:344`, inside the narrow-screen media block: `min-height:42px` | Change 42px to 44px (the base rule at `site.css:319` already says 44px; the media override lowers it) |
| `button.auth-social-button` Apple | 96 x 42 | same | same |
| `button.auth-social-button` Facebook | 96 x 42 | same | same |
| `/sign-in`: link "Create an account" | 99 x 14 | markup `web/assets/js/site.js:91` (`switcher`), class `.auth-switch` (`site.css:69`, `:110`, `:233`) | `.auth-switch a{display:inline-block;padding:15px 6px;margin:-15px -6px}` gives a 44 px tap area with no visual change |
| `/create-account`: link "Sign in" | 36 x 14 | same markup and rule | same fix (36 px wide also needs the 6 px side padding) |

The three social buttons are currently the "unavailable" style (`.is-unavailable`, greyed, `site.css:324`). They are still tappable, so they still count. Fixing the media-query line and the logo takes both auth routes from 5 to 1 (the switcher link) and to 0 with the `.auth-switch a` rule.

Owner: auth screens `site.js` / `site.css` are not in the ownership line; Claude 1 or Claude 2 (last editors of the auth work) to confirm.

## Public pages (context only, not part of this ask)

`/` 27, `/about` 12, `/how-it-works` 12, `/sell` 21, `/help` 12, not-found 12. Most come from the shared header and footer links, so one fix in the shared header/footer CSS clears many routes at once. Run the smoke locally and read `touchDetail` in `tools/qa/out/report.json` for the exact list.

## How to re-measure

```
node tools/qa/smoke.mjs --site web --widths 360
node -e "for (const r of require('./tools/qa/out/report.json')) if (r.touchDetail) console.log(r.name, r.touchDetail.map(d => d.sel + ' ' + d.w + 'x' + d.h).join(' | '))"
```

After a fix merges, run `node tools/qa/smoke.mjs --site web --update-baseline` in a QA PR to lower the numbers.
