# Compound Interest Calculator

See how a starting amount and monthly savings could grow. Everything is worked out in the browser.

Live demo: https://marialancy.github.io/compound-interest-calculator/

## Features

- Inputs: starting amount, monthly contribution, annual rate, years (decimals allowed), compounding frequency (monthly, quarterly, annually) and contribution timing (start or end of month), with clear validation messages
- A summary first: final balance, total contributed and total interest earned
- A stacked chart of contributions and interest over time, drawn in plain SVG, with a hover tooltip and keyboard support (arrow keys, Home, End)
- A year-by-year table that screen readers can navigate
- "What if" comparison: add a second scenario and overlay it on the chart
- Shareable link: both scenarios are stored in the URL hash
- Light and dark theme, visible focus, labelled inputs, respects reduced motion, works on a phone

## How it works

Compounding `n` times a year (12, 4 or 1) at a nominal annual rate gives a growth factor for one month of
`(1 + rate / n) ^ (n / 12)`. The calculator steps through the plan one month at a time:

```
start of month: balance = (balance + deposit) * growth
end of month:   balance = balance * growth + deposit
```

Interest earned is the balance minus the starting amount and every deposit. Years are rounded to the nearest whole
month. Figures are nominal estimates with no tax, fees or inflation.

The maths lives in [`src/core/compound.ts`](src/core/compound.ts) as pure functions. They are covered by Vitest
tests, including a 0% rate, no contribution, fractional years and checks against the closed-form formula.

## Develop

```sh
npm install
npm run dev        # local dev server
npm test           # unit tests (Vitest)
npm run build      # type check, then production build into dist/
npm run preview    # serve the production build
```

Requires Node 20 or newer.

## Project layout

- `src/core/`: compound maths, input validation, URL hash encoding, axis ticks, plus tests
- `src/ui/`: form, summary, SVG chart, table and theme toggle
- `src/styles/global.css`: the Sketchbook design tokens and components
- `.github/workflows/deploy.yml`: test, build and deploy to GitHub Pages

## Deploy

Pushing to `main` runs the workflow, which tests, builds and publishes `dist/` to GitHub Pages. In the repository
settings, set Pages to use **GitHub Actions** as its source. The Vite `base` is `/compound-interest-calculator/`.
