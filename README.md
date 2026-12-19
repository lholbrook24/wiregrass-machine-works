# Wiregrass Machine Works website

Static site for **wiregrassmachineworks.com**, served by GitHub Pages from the `main` branch root.

## Pages
- `index.html` home
- `services.html` CNC, lathe, 3D printing
- `parts.html` quick-turn parts showcase; each card links to `quote.html?product=<slug>`, which pre-fills the form (product list lives in `assets/js/site.js`)
- Local SEO pages: `cnc-machining-dothan-al.html`, `cnc-turning-lathe-dothan-al.html`, `3d-printing-dothan-al.html`, `custom-metal-parts-wiregrass.html` (each has LocalBusiness, Service, FAQ and breadcrumb schema)
- `quote.html` quote request with file upload (posts to the Apps Script in `apps-script/`, falls back to email if not set up)
- `about.html` about + contact
- `404.html`

Styles in `assets/css/site.css`, small script in `assets/js/site.js`, logos and icons in `assets/img/`.

## Editing
Edit the HTML directly on GitHub (pencil icon) and commit. GitHub Pages republishes in about a minute.
The header and footer are repeated in each page, so change every page if you edit them. Add any new page to `sitemap.xml`.

## To do
- Add phone number once the Google Voice number is set up
- Add real job photos as work comes in
- Quote form posts to a Google Apps Script web app (apps-script/Code.gs) set in assets/js/config.js; analytics ID also goes there
