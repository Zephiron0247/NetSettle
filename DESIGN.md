# NetSettle design brief

## Rules
- Change only the look and page structure. Do NOT change `src/lib/`, `src/app/api/`, `scripts/` or the database.
- In `WalletPanel`, `SettlePanel`, `HistoryPanel` and `page.tsx`, keep every request, state and message working as now.
- History stays limited to the current tab (`sessionStorage`).
- Brand files are ready: `src/components/Logo.tsx`, `src/components/SocialLinks.tsx`, `src/app/icon.svg`, `src/app/opengraph-image.png`. Use them as they are. Delete `src/app/favicon.ico`.
- No new UI kit. Use Next.js, Tailwind and hand-written components.
- Do not commit or push.

## Who it is for
Groups who owe each other money. They may not know anything about blockchain.
Voice: plain, short, confident. No buzzwords.

## Page (one scrolling page)

### Header (sticky, thin bottom border)
Left: `<Logo />` (click scrolls to top). Middle: "How it works", "Use cases".
Right: sun/moon theme button, then "Use it" as the rightmost button (smooth scroll to `#app`).
On phones keep logo, theme button and "Use it".

### 1. Welcome
Left aligned. On wide screens: text left, demo right. On phones: stacked.
- Headline: "Everyone owes someone. Pay only what's left."
- Line: "NetSettle cancels out a group's debts and settles the rest in one Stellar transaction."
- Buttons: "Use it" (filled), "Try the demo" (outline).

### 2. Demo (no wallet, nothing saved)
Five sample bills, run through `netPayments()` from `src/lib/netting.ts` in the browser:

| Owes | To | Amount |
|---|---|---|
| Asha | Bolt | 100 |
| Bolt | Cedar | 80 |
| Cedar | Asha | 50 |
| Cedar | Delta | 30 |
| Delta | Bolt | 20 |

Button "Net these bills": the five rows fold into the result (Asha pays Bolt 40, Asha pays Delta 10).
Show "280 owed, 50 actually moves". "Reset" restores the rows. This is the page's only large animation.

### 3. How it works
A vertical timeline joined by one line, steps alternating left and right on wide screens, all on one side on phones: Join with a wallet, Add bills, Everyone approves, Paid together with proof.

### 4. Use cases
Trips, flatmates, clubs and events, small teams. A simple two-column list with one concrete sentence each.

### 5. Proof
"Tested with 15 people: 29 bills became 10 payments. 805.50 moved instead of 1506.50."
Link: https://stellar.expert/explorer/testnet/tx/5e8df454a7480c2288a78882359686e4fa728f083b1ef78dcd4e36e1fa7baa56

### 6. Good to know
Runs on Stellar Testnet with test money (NUSD). No logins yet, so bills are shared. Up to 19 people per settlement. A fingerprint of the bills is stored on Stellar, so later edits can be detected.

### 7. The app (`id="app"`)
Three clearly numbered blocks: 1 Join, 2 Bills, 3 Settle. History below.
- Every button has idle, loading, success and error states. Show errors in plain words next to the button.
- "Waiting for" shows each name as a small chip.
- Empty states say what to do next.
- Settle: show "N still to approve" above the chips.
- If approvals are being collected, "Start settlement" first asks: "Start again? Approvals collected so far will be lost."
- "Start settlement" is disabled when there are no bills.
- After payment, add a "Copy proof link" button next to "View proof".
- Status messages use `aria-live="polite"`.

### Footer
Short line about NetSettle. "Connect": `<SocialLinks />`.
"© 2026 NetSettle. All rights reserved."

## Look

### Reference screenshots (zk.kxnl.in)
Take: the large headline with lots of space around it, one filled and one outline button side by side, the timeline.
Do not take: the wavy gradient background, italic serif accent words, faint grey text, feature card grid.

### Page details
Title "NetSettle: settle group debts on Stellar", with a one-line meta description. Set `metadataBase` to https://netsettle.netlify.app. The header link of the section in view is highlighted.

### Font
IBM Plex Sans via `next/font` (400, 500, 600). `tabular-nums` for all amounts.
Sizes: headline `clamp(2.25rem, 5vw, 3.5rem)`, section titles 1.75rem, body 1rem, small 0.875rem.

### Colors (use only these, as CSS variables)
| Token | Light | Dark |
|---|---|---|
| background | #FFFFFF | #101317 |
| surface | #F7F7F5 | #181C22 |
| border | #E6E8EB | #2A3038 |
| text | #1C1F26 | #EAECEF |
| muted | #5E6673 | #9AA3AE |
| accent (filled buttons) | #F4B905 | #F4B905 |
| text on accent | #1C1F26 | #1C1F26 |
| link | #8A6100 | #F4B905 |
| success (receives, verified) | #0B7A53 | #2EBD85 |
| error | #B3261E | #FF6B63 |

The accent is only for main actions. Everything else is neutral.

### Shape and motion
- Radius 8px. Borders instead of shadows. Content width 1120px. Spacing in steps of 8px.
- Hover: slight color change, 150ms. Visible keyboard focus ring.
- Respect `prefers-reduced-motion`.

### Theme
Follows the system at first, remembers the choice, no flash on load, sun/moon icon swaps instantly.

## Never
Gradients, gradient text, glows, glassmorphism, blobs, particle or grid backgrounds, emoji as icons, rows of identical feature cards, fade-in on every section, fake stats, fake testimonials, stock art, words like "seamless", "revolutionize", "unlock".

## Done when
- Looks right at 360, 768 and 1440px and in a half-width split window. No sideways scroll.
- Both themes are readable everywhere.
- `npm run build` and `npx vitest run` pass.
- Join, add bill, start settlement, approve and history work as before.
