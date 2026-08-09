# CU6 — Localized landing

Status: built locally and ready for owner review. Nothing in this repository was deployed by CU6.

## Preservation contract

CU6 extends the original Curio landing repository. It does not replace the page or create a second design. The build stops if any of these protected inputs change:

- `index.html`
- `style.css`
- `script.js`
- App Store and Google Play badge SVGs
- existing English and Spanish hero screenshots

The original root page therefore remains byte-for-byte unchanged, including its English/Spanish presentation and store-button behavior. The generated `/en/` and `/es/` routes reuse that exact visible copy and those exact screenshots; the nine new locale routes use the same page structure and controls.

The Manna localization docs described its final route/legal contract but did not contain a postmortem. Its Git history showed the practical failure mode: the localization commit rewrote the root page and shared presentation files. Curio prevents that regression with fixed baseline hashes in `scripts/build.mjs` and validation in `scripts/validate.mjs`.

## Published locale contract

`PUBLISHED_LOCALES` in `src/locales.mjs` is the single source for build routing, the language picker, footer navigation, canonical/hreflang, Open Graph locales, sitemap entries, schema language, and screenshot selection.

| App locale | Route | Screenshot locale | Legal documents |
| --- | --- | --- | --- |
| English | `/en/` | existing EN | English |
| Español | `/es/` | existing ES | Spanish |
| Français | `/fr/` | CU5 FR | English, disclosed in link labels |
| Português (Brasil) | `/pt-br/` | CU5 PT-BR | English, disclosed in link labels |
| Bahasa Indonesia | `/id/` | CU5 ID | English, disclosed in link labels |
| Türkçe | `/tr/` | CU5 TR | English, disclosed in link labels |
| Deutsch | `/de/` | CU5 DE | English, disclosed in link labels |
| Italiano | `/it/` | CU5 IT | English, disclosed in link labels |
| Polski | `/pl/` | CU5 PL | English, disclosed in link labels |
| 日本語 | `/ja/` | CU5 JA | English, disclosed in link labels |
| 한국어 | `/ko/` | CU5 KO | English, disclosed in link labels |

There is no browser-language detection, automatic redirect, or new tracking. Locale changes happen only after a person chooses a route in the language picker or footer.

## Approved inputs and SEO

- Page titles, descriptions, and lead-term placement use the approved CU4 market copy.
- The honey demo and tone examples reuse the approved CU5 fact-card and tone-card strings. The second, octopus demo keeps the original landing's three-heart example and adds two distinct, conservatively worded facts checked against primary scientific literature.
- New hero images are exact copies of the approved CU5 framed phone sources. Localized Open Graph images are the exact approved CU5 feature graphics.
- `docs/cu5-assets.json` records the CU5 manifest hash, original paths, output paths, and SHA-256 hashes.
- Every route includes localized title/description, canonical, reciprocal hreflang, OG/Twitter metadata, `MobileApplication` and visible `FAQPage` schema, localized alt text, and the unchanged store destinations/badge graphics.
- `sitemap.xml` and `robots.txt` are generated from the same locale contract.

## Verification

Run:

```sh
npm test
```

The deterministic validator checks 11 routes, protected EN/ES inputs, store button counts and destinations, reciprocal hreflang, visible FAQ/schema parity, ASO lead-term presence, legal fallback, CJK font imports, CU5 image dimensions and hashes, sitemap coverage, local dependencies, and the absence of automatic locale inference.

Rendered QA on 2026-08-09 covered all 11 routes at 390×844, 640×900, 768×1024, 960×1024, and 1440×1000. It found no content overflow, missing image, wrong route language, footer overflow, or console error. Japanese and Korean rendered with their Noto families. Reduced-motion removed visible animation. The scrolled mobile picker retains a 4 px visual gap from the Download button, the demo exposes a polite live region and moves keyboard focus between its controls, both demo topics return three distinct fact cards, tone tabs expose their pressed state, and the FAQ expands correctly. The legal and support destinations returned HTTP 200.

Review captures are in `docs/qa/`.
