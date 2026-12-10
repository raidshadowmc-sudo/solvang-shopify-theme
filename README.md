# SOLVANG — Open-Source Shopify Online Store 2.0 Furniture Theme

Architectural, zero-framework Shopify Online Store 2.0 theme built specifically for furniture brands, timber joinery workshops, and interior studios. Compatible directly with **Shopify Admin -> Themes -> Connect from GitHub** or ZIP upload (`.shopifyignore` keeps CI/preview tooling out of your store sync).

![SOLVANG Storefront Preview](preview/showcase.png)

---

## Features Built for Furniture Retail

- **Architectural Gallery System**: Balanced hairline layout tokens (`#FFFFFF`, `#F4F4F2`, `#171614`, `#6E563B`), responsive container grid across desktop, tablet, and 390px mobile, and customizable typography & colors via `config/settings_schema.json`.
- **Material & Timber Finish Swatches (`snippets/product-card.liquid`, `sections/main-product.liquid`)**: Interactive wood, leather, and fabric finish dots (`Natural Oak`, `Smoked Walnut`, `Natural Ash`, `Chalk Boucle`, `Cognac Leather`) that swap variant photos and add-to-bag state without page reloads.
- **Interactive Shop-the-Room Lookbook (`sections/room-lookbook.liquid`)**: Positionable room hotspot markers with dimensions (`W x D x H`), pricing, and one-click add-to-bag cards.
- **Craftsmanship & Dimensions Accordion (`sections/craftsmanship-split.liquid`, `sections/main-product.liquid`)**: Key-value kiln/timber specification table and collapsible PDP accordions for tolerances, wood care, and white-glove freight.
- **AJAX Slide-Over Bag Drawer (`sections/cart-drawer.liquid`)**: Live `/cart.js` quantity controls, complimentary white-glove delivery progress bar (`free_shipping_threshold`), and freight/elevator access notes saved via `/cart/update.js`.
- **Predictive Search & Faceted Collection Filters (`sections/header.liquid`, `sections/main-collection.liquid`)**: Debounced `/search/suggest.json` product lookup and storefront facet filtering/sorting.
- **Zero External JS Runtime**: Pure ES modules (`assets/theme.js`) and modular CSS (`assets/theme.css`). Includes five bundled architectural starter visuals (`assets/*.jpg`) so initial theme setup renders complete scenes immediately before merchant photography is uploaded.

---

## Theme Structure

```text
solvang-shopify-theme/
├── assets/          # theme.css, theme.js, and architectural default photography
├── config/          # settings_schema.json, settings_data.json
├── layout/          # theme.liquid
├── locales/         # en.default.json, en.default.schema.json
├── sections/        # 12 OS 2.0 Liquid sections + header-group.json / footer-group.json
├── snippets/        # product-card.liquid, price.liquid, icon.liquid, meta-tags.liquid
├── templates/       # JSON templates (index, product, collection, cart, search, page, 404)
├── preview/         # Static local preview (open preview/index.html in browser)
└── scripts/         # validate_theme.mjs (JSON/schema/Liquid tag static verifier)
```

---

## Install on Shopify

### Option A: Connect Directly via GitHub
1. Fork or clone this repository under your GitHub account.
2. In **Shopify Admin -> Online Store -> Themes**, click **Add theme -> Connect from GitHub**.
3. Select this repository and branch `main`. Shopify automatically ignores `scripts/`, `preview/`, and repo docs via `.shopifyignore`.

### Option B: Shopify CLI
```bash
shopify theme dev --store your-store.myshopify.com
shopify theme push
```

## Local Validation & Preview

```bash
# Validate all JSON schemas, Liquid section tags, and asset links
node scripts/validate_theme.mjs

# Verify ES module JS syntax
node --check assets/theme.js
```

Open `preview/index.html` locally (via any static server) to inspect typography, finish swatches, room lookbook hotspots, and the slide-over bag drawer without a Shopify sandbox.

## License

MIT
