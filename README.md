This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

Hello world!
## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

# About BachatBite
BachatBite is a centralized takeout deal-optimizer application designed to help budget-driven eaters across Pakistan find the lowest-cost meal options tailored to their needs. Existing solutions split this experience across separate platforms—such as food aggregators, bank-card checkers, and direct restaurant apps—which forces users to juggle multiple tools and still overpay due to hidden packaging fees, menu markups, weekday restrictions, and discount caps. BachatBite brings three core jobs together in one place: matching eligible bank-card and wallet discounts, calculating the true net payable bill for both pickup and delivery, and optimizing the best meal combination per serving so users get the maximum possible food for every rupee.

The brand identity centers on a **Raccoon ("Deal Bandit")** mascot—cheeky, street-smart, unapologetically frugal, and focused on catching hidden fees before checkout. The mascot gives BachatBite an unmistakable silhouette for icons and a distinct personality for loading text, empty states, and savings celebrations, standing out from utility-only competitors and avoiding associations with bears, pandas, or cheetahs. On the trust and privacy side, the app never asks for card numbers, CVV codes, expiry dates, or bank logins; users only select their bank, card network, and card tier locally on their device.

For the v1 product scope, BachatBite serves one primary user archetype—the "Max-Savings Deal Bandit"—which covers both solo and group orderers on the same screen through a simple servings stepper. Every deal displays a side-by-side comparison of the true final cost for both pickup and delivery, along with the exact rupee savings delta for picking up in person. To compare solo items and family boxes fairly, prices are normalized into a **Price per Serving** and an approximate cost per core item (marked with a `~` prefix and an explanation of how mixed combos are weighted). Deals are ranked using a **Value Index**, with 1-tap sort pills allowing users to switch to Lowest Total, Lowest per Serving, Distance, or Best Macros at any time. Instead of building in-app checkout or payment processing for v1, the app generates a guided **"Steal This Deal" Handoff Playbook** with exact steps on which app or counter to use, what items to add, which promo code to copy, and which card to pay with.

For information architecture and user experience, BachatBite drops first-time users straight into live deals for their selected city with zero login walls or onboarding quizzes, prompting them to add their cards through a dismissible inline banner. Navigation uses a **three-tab mobile bottom bar**: **Deals** (`/`), **My Cards** (`/cards`), and **Playbooks / Saved** (`/playbooks`), with local data settings and backup options tucked into a utility modal. Cross-deal **Compare** lives directly inside the Deals feed as a sticky floating tray that opens an overlay sheet for 2–4 pinned deals, preserving scroll position and filters without leaving an empty tab. Filters—including Max Budget, Fulfillment Mode, Radius/Distance, Cuisine, Open Now, and Eligible-Only—open in a Filter Drawer bottom sheet inside Deals. Because v1 relies on automated scraping and feeds, every deal carries a freshness status (Fresh, Aging, or Stale) alongside timestamps evaluated in Pakistan Standard Time (`Asia/PKT`) and a lightweight mismatch flag button so stale rules do not break user trust. All derived item costs and unverified nutrition estimates are transparently labeled, and missing data is shown as "Not published" rather than zero.

Technically, the v1 build is guest-only with local device storage (plus a JSON export/import backup inside Settings so users do not lose their cards or playbooks) and uses CSS logical properties so the English-only v1 remains ready for future Urdu/RTL expansion. The platform strategy starts with an API-decoupled Next.js 16.5 PWA for fast validation and offline caching of saved cards and Playbooks. From there, the static export (`output: 'export'`) is wrapped inside Capacitor 9 for App Store and Play Store release—keeping detail views as query-parameter routes or client sheets rather than server-rendered dynamic routes—with the option to scale later into a Turborepo monorepo using Expo SDK 59 if deeper native performance is needed.

---

## Core User Research Questions & Observed Answer Patterns
To validate the design assumptions before full development, the following 10 interview questions and observed behavioral patterns serve as a neutral baseline for testing with real users.

1. **Apps opened and order:** *Walk through the last time cheap takeout was ordered—which apps were opened, and in what order?*
**Observed pattern:** Users typically start on **foodpanda**, jump to 1–2 direct chain apps (such as KFC, Cheezious, or Domino’s) for exclusive deals, check bank SMS or a card-discount app if paying by card, and usually stop after 2–3 apps out of fatigue.
2. **Extra effort willing to make:** *What extra effort will users actually make to save money—switching restaurants, installing a brand’s app, using a specific card, or picking up?*
**Observed pattern:** Users gladly switch to a specific card they already own, tweak items to hit a promo threshold, or open a chain app for a regular favorite. They are rarely willing to split one meal across two restaurants or travel far for small savings.
3. **Unexpected final bills:** *When was a final bill higher than expected—what fees or markups pushed it up?*
**Observed pattern:** Online menu markups (often 20–40% higher to offset aggregator commissions), service fees, packaging fees, small-order fees, and higher provincial sales tax on cash versus digital payments can push a Rs. 500 meal past Rs. 700.
4. **Minimum rupees saved for pickup:** *How much money (in rupees) needs to be saved before users pick up food themselves instead of getting delivery?*
**Observed pattern:** Roughly **Rs. 150–300** for a nearby solo order, and **Rs. 350–500+** if pickup requires a drive, bad weather, or extra time—with tighter-budget buyers willing to walk for less.
5. **Cards/wallets held and tracking:** *How many bank cards or wallets are used, and how are discounts remembered?*
**Observed pattern:** Users typically hold **1–3 debit or credit cards** (often their own plus family) alongside a mobile wallet. Most rely on memory, WhatsApp/SMS promos, card-deal apps, or asking the cashier which bank gets a discount.
6. **Card privacy comfort:** *What is the most card information users feel safe giving a deal app (bank and card type, last 4 digits, or full number)?*
**Observed pattern:** **Bank name, debit/credit, network, and tier only.** Nearly all users refuse to share full card numbers, CVV codes, expiry dates, or bank logins with a third-party deal app.
7. **Failed checkout deals:** *When did a discount or card deal fail at checkout—what was the hidden catch?*
**Observed pattern:** Wrong weekday rules, **credit-only restrictions** (excluding debit cards), **card tier limits** (Classic vs. Platinum/Infinite), **dine-in-only** fine print, unmet minimum spend, or per-transaction **Rs. caps**.
8. **Comparing different combos:** *When comparing two different combos (such as a pizza box vs. burgers), how is the better deal picked?*
**Observed pattern:** Quick mental math dividing the final bill by the **number of people** or main items actually wanted, while mentally discounting extra fries or drinks that would not be ordered alone.
9. **Other deciding factors:** *Besides lowest total price, what else decides the pick (cost per person, distance, portion size, or protein/calories)?*
**Observed pattern:** **Cost per person**, **portion size / how filling the meal is**, **distance or wait time**, **brand/craving**, and—for health- or gym-focused buyers—approximate **protein and calories**.
10. **External handoff tolerance:** *Do users mind leaving a deal app to finish paying in the restaurant’s app or at the counter?*
**Observed pattern:** Acceptable when the savings are real (around Rs. 150–300+), as long as the app provides the exact bundle name, promo code, fine print, and winning card upfront instead of forcing users to search all over again.
