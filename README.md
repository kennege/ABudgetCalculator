# A Budget Calculator

Split your income into buckets by percentage and see what each one adds up to by day, month, year and over 30 years. Includes presets, currency choice, CSV download and import, inflation and pay-rise settings, pay day transfers, a print view, a savings goal calculator, a compound interest calculator, a mortgage offset calculator and a home build cost calculator, each with a downloadable Excel template.

There are no accounts and no server. The budget is saved in the visitor's browser (`localStorage`) and nothing is uploaded.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # production build into dist/
```

## Layout

- `src/lib/` pure logic with unit tests in `tests/`: budget maths, presets, CSV, currency, compound interest, storage
- `src/pages/` the browser code for each page
- `index.html`, `savings-goal/index.html`, `compound-interest/index.html` the pages
- `src/ui/` shared drawing code (the SVG chart)
- `public/` files copied as-is (logo, social image, sitemap, robots, CNAME, 404)
- `public/templates/` the downloadable Excel templates linked from the offset and home build pages

## Deploy

`.github/workflows/ci.yml` runs the tests and builds on every push and pull request. Pushes to `master` deploy `dist/` to GitHub Pages. In the repository settings under Pages, set the source to "GitHub Actions". The `CNAME` file keeps the custom domain.
