# Contributing

## Development

Hexo caches the rendered stylesheet by the entry file only, so after editing a `source/css/_*.styl` partial run `hexo clean` before `hexo generate`.

## Testing

```sh
cd test
npm ci
npm test
npx playwright install chromium
npm run test:e2e -- --project=chromium-desktop --project=pixel-7
```

- `test/site/`: a site of placeholder posts, pages and images, and in `variants.js` the theme options of each build
- Markdown: hexo-renderer-markdown-it with its footnote, sup, sub and abbr plugins and heading permalinks; the `marked` variant uses hexo-renderer-marked
- `npm run build`: builds the site once per variant into `test/out/`, copying the theme in with the files `package.json` publishes
- `npm run test:unit` (`node:test`): option precedence, the merge of site and theme options, section membership, pairing of translations, OpenCC conversion and link rewriting
- `npm run test:static` (`node:test`, on `test/out/`): warnings of each build, pages of every kind in every language, the markup of each option, `<html lang>`, hreflang, canonical and noindex, verification and analytics tags, search indexes, converted text and code blocks, and every link on the site
- `npm run test:e2e` (Playwright): horizontal scrolling on every kind of page with a screenshot of each, the header on one row, the narrow menu, pages with fonts and CDNs blocked, the table of contents and its drawer, the language switch and redirect, search, the four styles of the page of all tags, code copy, image zoom, back to top, thumbnails, pagination, the not-found page and an axe check
- Browser projects: Chromium, Firefox and WebKit on the desktop, Pixel 7, iPhone 17 and iPad (gen 7)
- `SPHENE_CHROMIUM=/path/to/chrome`: runs the Chromium projects with a Chromium already installed
- `.github/workflows/test.yml`: the build and unit tests on Ubuntu, Windows and macOS with each maintained Node.js release line and the lowest in `engines`; every browser project on Ubuntu, WebKit on macOS and Chromium on Windows
