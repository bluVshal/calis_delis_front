# Calis Delice International: front end

A demo bakery where customers pre-order bread, viennoiserie and Mauritian
pastries, pick a half-hour pickup window, and pay. Payment is simulated in the
live demo.

**This is a portfolio project.** The bakery is fictional, nothing is for sale,
no real payment is ever taken, and all orders are wiped every night.

**Live demo:** https://calis-delis.vercel.app

<!-- Add a screenshot here: ![The menu page](docs/screenshot.png) -->

This repository is the React front end. The API, database and payment logic
live in [calis_delis_back](https://github.com/bluVshal/calis_delis_back).

**[Read how it works](https://github.com/bluVshal/calis_delis_back/blob/main/docs/HOW-IT-WORKS.md)**, with a diagram and a real example.

## What you can do on the site

- **Browse the menu.** Thirteen items in four categories: bread,
  viennoiserie, pastries and celebration cakes. Filter by category and open
  any item for details.
- **Pre-order for pickup.** Choose a day, then a half-hour window. Each window
  takes a limited number of orders and each item has a daily batch size, so
  the page shows what's still available and greys out the rest. Cakes need
  two days' notice, so earlier times aren't offered.
- **Pay, without real money.** The live demo marks orders as paid straight
  away. With a Stripe test key, the API uses Stripe's test checkout and holds
  your slot and items while you pay.
- **Track your orders.** See each order's status and the confirmation email
  it would have sent, shown on screen instead.
- **See the manager's side.** A read-only view of the next three days'
  pickups, stock left today and tomorrow, and two weeks of sales.
- **Festive offers.** Through 31 December 2026: 12% off the Bûche de Noël,
  8% off the other celebration cakes, and 10% off pastries. Prices show the
  usual price struck through. The API applies the discount, so the browser
  never decides what a customer pays.
- **English or French.** Switch from the header. The choice is remembered,
  and dates, times and prices follow the language. Times always show in
  Mauritius time, wherever the visitor is.

## Details worth a look

- **3D product cards.** On a desktop with a mouse, hovering a product card
  lifts its picture into a live 3D scene (Three.js and GSAP). The 3D code is
  large, so it only downloads once a card is on screen and the browser is
  idle. It is skipped entirely on touch screens, without WebGL, and for
  visitors who ask their system for reduced motion.
- **Safe by design.** One-click demo accounts instead of sign-ups, so nobody
  types real details. A permanent "demo store" banner. `noindex` in the page,
  in `robots.txt` and as a response header, so the shop never appears in
  search results.
- **Graceful failures.** If the API can't be reached, pages say products are
  unavailable and offer a Try again button instead of breaking.
- **Accessibility.** A skip link, visible focus rings, labelled controls,
  status messages announced to screen readers, and the page language kept in
  step with the chosen language.

## Built with

React 19 · React Router 7 · Vite · i18next · Three.js · GSAP · plain CSS

## Run it locally

You need the API running first. See the
[back end's README](https://github.com/bluVshal/calis_delis_back#run-it-locally).

```sh
npm install
npm run dev
```

Then open http://localhost:5180. The port is fixed (it fails instead of
moving), because the API sends visitors back to this address after payment.
In development, Vite forwards `/api` requests to the API on port 4000.

### Settings

Copy `.env.example` to `.env` if you need either of these:

| Variable | What it's for |
|---|---|
| `VITE_API_URL` | Production only: the deployed API's address, without a trailing slash. |
| `VITE_PORTFOLIO_URL` | Link to the developer's portfolio, shown in the footer. |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server on port 5180. |
| `npm run build` | Builds the site into `dist/`. |
| `npm run preview` | Serves the built site on port 5180. |
| `npm run placeholders` | Redraws the placeholder product pictures in `public/products/`. |

## Project layout

```
src/
  pages/        One component per page: menu, product, basket, checkout, orders, manager
  components/   Layout, product cards, buttons and other shared pieces
  hover3d/      The 3D hover effect, loaded on demand
  i18n/         English and French text, product names and error messages
  api.js        Calls to the API, with friendly errors
  session.jsx   The demo sign-in and the basket (kept across reloads)
  format.js     Prices, dates and times in the visitor's language
```

## Deploying

The site deploys to Vercel as a static build. `vercel.json` sends every path
to `index.html` so links to any page work, and adds the `noindex` header. Set
`VITE_API_URL` to the API's address before building.
