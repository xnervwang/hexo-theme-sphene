# Sphene

A paper-toned, typography-first theme for [Hexo](https://hexo.io/).

Demo: [xnerv.wang](https://xnerv.wang), the author's blog, also in [English](https://xnerv.wang/en/).

![The home page of the demo site in English](screenshots/home.webp)

- Year-grouped, numbered post index on the home, archive, category and tag pages
- Sections that group categories, each with list pages, a menu entry, optional thumbnails and its own post settings
- Page of all tags drawn as a tag graph, a rotating sphere, a word cloud or a book index
- Post pages with the date, reading time and tags under the title or in a side column, a drop cap, and a table of contents that folds above the text and opens from a corner button in a drawer, or stands beside the text on either side, marking the section being read
- Local search, code copy buttons, MathJax on demand
- Open Graph tags, site verification, Baidu Tongji, Google Analytics 4, Umami, Plausible and giscus, all off until configured
- Back-to-top button, reading progress bar and click-to-enlarge images, written without libraries
- Site files for extra `<head>` markup, markup before `</body>` and extra styles, kept out of the theme
- Simplified Chinese, Traditional Chinese and English interface text, and an optional copy of the whole site in each language, with translated posts, OpenCC conversion, hreflang links and a language switch that remembers the reader's choice

## Screenshots

A post with its table of contents beside the text, marking the section being read:

![A post page with the table of contents in the right margin](screenshots/post.webp)

A section list with thumbnails and the section's categories in the margin:

![The Life section list with thumbnails and a category list](screenshots/section.webp)

The page of all tags drawn as a tag graph:

![The tags page drawn as a graph of tags linked by shared posts](screenshots/tags.webp)

The home page on a phone:

<img src="screenshots/mobile.webp" width="320" alt="The home page on a phone">

## Requirements

- Hexo 8 and Node.js 20.19 or a later 20.x, or 22.12 or later
- Templates use the Nunjucks renderer built into Hexo; nothing to install
- Styles need [hexo-renderer-stylus](https://github.com/hexojs/hexo-renderer-stylus) 3 or later
- Converting a language's text with OpenCC (`i18n.convert`) needs [opencc-js](https://github.com/nk2028/opencc-js) 1.4 or later in the site: `npm install opencc-js`

## Install

From npm:

```sh
npm install hexo-theme-sphene
```

The package lists hexo-renderer-stylus as a dependency, and Hexo loads plugins named in a theme's `package.json`.

Or from git, in which case the site installs the renderer itself:

```sh
git clone https://github.com/xnervwang/hexo-theme-sphene themes/sphene
npm install hexo-renderer-stylus
```

Then in the site's `_config.yml`:

```yaml
theme: sphene
```

## Configure

Put overrides in `_config.sphene.yml` at the site root; do not edit the theme's [`_config.yml`](_config.yml), which lists every option with a comment.

How the two files combine:

- Hexo merges the site file into the theme defaults key by key, so a site sets only the keys it changes.
- Hexo merges lists by appending, which would keep every default item. Sphene therefore takes `menu`, `fonts.families`, `footer.social`, `tags_page.exclude`, `sections.items`, `thumbnail.lookup`, `thumbnail.front_matter_keys`, `i18n.languages` and `i18n.match` from the site file whole whenever the site sets them.
- An empty value (`key:`) overrides the default with nothing, which turns that option off; to keep a default, leave the key out.
- `theme_config` in the site's `_config.yml` works the same way and wins over `_config.sphene.yml`.

```yaml
# _config.sphene.yml
logo:
  image: /images/logo.png
menu:
  home: /
  archives: /archives/
  github:
    url: https://github.com/you
    label: GitHub
post:
  toc:
    max_depth: 4
analytics:
  google: G-XXXXXXXXXX
```

## Options

### Site identity

| Option | Default | Notes |
|---|---|---|
| `logo.image` | empty | Image left of the site title |
| `logo.width`, `logo.height` | `58`, `58` | Pixels on wide screens; narrow screens use about 70% |
| `subtitle.display` | `all` | `all`, `home` or `none`; the text is `subtitle` from the site's `_config.yml` |
| `subtitle.line_breaks` | `false` | `true` keeps each `<br>` in the subtitle as a line break |
| `favicon.ico`, `png32`, `png16`, `apple_touch_icon` | files at the site root | `favicon.ico`, `favicon-32x32.png`, `favicon-16x16.png`, `favicon.png` |
| `favicon.svg`, `favicon.manifest` | empty | SVG icon and web app manifest |
| `theme_color` | empty | Mobile browser toolbar colour; empty follows `style.paper`, `false` leaves it to the browser |

### Navigation

| Option | Default | Notes |
|---|---|---|
| `menu` | home, categories, archives, about | `key: path`, `key: {url, label, new_tab}` or `key: {section: <key>}`; replaced whole by the site's menu, so it also sets the order |

- A label comes from `label`, then `menu.<key>` in the language files, then the key itself; `label` may be a map such as `{zh-CN: 项目, en: Projects}`.
- `{section: tech}` links to that section's list and takes the section's label unless the entry has its own; an unknown key is left out with a warning.
- On a post page the entry of the post's section is marked as current; without one, the home entry is.
- Absolute URLs open in a new tab unless `new_tab: false`; an entry set to `false` is left out.

### Languages

With `i18n.enable` the site gets a copy of every page for each language after the default one, under that language's prefix: the home page, section lists, archives by year and month, the tag and category pages, standalone pages, the not-found page and every post. The default language keeps its addresses.

```yaml
# _config.sphene.yml
i18n:
  enable: true
  languages: [zh-CN, zh-TW, en]
  default: zh-CN
menu:
  home: {url: /, label: {zh-CN: 首页, en: Home}}
sections:
  items:
    - key: tech
      label: {zh-CN: 技术, en: Tech}
```

| Option | Default | Notes |
|---|---|---|
| `i18n.enable` | `false` | Off, the theme builds the site as if this part did not exist |
| `i18n.languages` | the site's `language` | Codes of `languages/*.yml` files; replaced whole by the site's list |
| `i18n.default` | the first language | Language of the addresses without a prefix |
| `i18n.prefix` | `zh-TW: zh-tw`, `en: en` | Prefix of each other language; a language left out uses its code in lower case |
| `i18n.pair_suffix` | `zh-TW: _tw`, `en: _en` | File name ending that makes a post the translation of the post named without it |
| `i18n.convert` | `zh-TW: s2twp` | OpenCC configuration that writes a language's text from the default language: `s2twp`, `s2tw`, `s2t`, `s2hk`, `s2hkp`, `t2s`, `tw2s`, `tw2sp`, `hk2s`, `hk2sp`, `t2tw`, `t2hk`, `tw2t`, `hk2t`; `false` turns it off |
| `i18n.html_lang` | `zh-CN: zh-Hans`, `zh-TW: zh-Hant` | Tag written into `<html lang>`, `lang` attributes and hreflang; a language left out uses its code |
| `i18n.match` | Simplified: `zh-CN`, `zh-SG`, `zh-Hans`, `zh`; Traditional: `zh-TW`, `zh-HK`, `zh-MO`, `zh-Hant` | Browser languages each language takes, as prefixes; a language left out takes its code and its first subtag; replaced whole by the site's map |
| `i18n.auto_detect` | `true` | On a first visit, the home page follows the browser's first language |
| `i18n.remember` | `true` | The reader's choice from the language switch holds across visits; `false` keeps it until the tab is closed |
| `category_labels` | empty | Name a category shows in the other languages, as `{编程: {en: Programming}}`; the default language and a language left out show the name itself |
| `tag_labels` | empty | The same for tags: post tag lists, tag pages, the page of all tags and `article:tag` |

Translations:

- A post is the translation of another when its front-matter sets `lang` to one of the other languages and `translation` to the other post's slug or file name, with or without `_posts/` and the extension. A post whose file name ends with a language's `pair_suffix` is the translation into that language of the post named without the suffix, unless its `lang` names another language.

  ```yaml
  title: A few notes on C++
  lang: en
  translation: cpp-notes.md
  ```

- A translation is published at the prefix of its language followed by the address of the post it translates, e.g. `/en/cpp-notes/`, together with its asset folder; the address its own file name would give is not generated.
- The default site leaves translations out: its lists, previous and next links, feed, search index, sitemap and tag and category counts see only the posts they translate.
- A post and its translations are one article. They share its number, date, tags, categories and section, so every language lists them in the same place and the tag and category pages match. A translation's own `tags`, `categories` and `date` are not used.
- A language without a translation of a post shows the post converted when `i18n.convert` has that language, and in its own language otherwise. Such a page is noted as "Chinese only" (`language.only.<code>` in the language files), marks the text with `lang`, names the post's own page as canonical, carries `noindex` and is left out of the hreflang links.
- A standalone page placed under a prefix, such as `source/en/about/index.md`, is that language's copy of the page at the same address; other pages are copied like posts.
- Problems are reported when the site is built: a `translation` that names no post, a `translation` without a `lang` of another language, a second translation into the same language, a missing language file, or `i18n.convert` without opencc-js. A post that cannot be paired stays a post of its own.

Addresses and links:

- Every page of another language links to the copies in that language: the menu, lists, tags, pagination and the links in post text. A link whose text is its own address gets the new address as its text too. Links to files with no copy, such as the feed and downloads, stay as they are.
- Tag and category addresses keep their names under the prefix, e.g. `/zh-tw/tags/数据库/`; converted pages change only the names shown.
- `<html lang>` follows the page's language. Every indexable page lists its versions with `<link rel="alternate" hreflang>` and an `x-default` link to the default language.
- Each other language gets its own search index at its prefix, e.g. `/en/search.xml`, written by the theme in the format of hexo-generator-searchdb. It holds the text that language's pages show, so a result opens the page it was found on, and the default index stays as the plugin writes it.
- The feed and the sitemap from hexo-generator-feed and hexo-generator-sitemap cover the default language only; search engines find the other copies through hreflang.

Converted text:

- In a language with `i18n.convert`, the whole page is converted after it is rendered: post titles, summaries and text, the names of tags, categories, sections and menu entries that have no label in that language, and `alt`, `title` and meta descriptions. Interface text comes from that language's file.
- Left unconverted: `<pre>`, `<code>`, `<kbd>`, `<samp>`, scripts, styles, SVG and MathML; URLs in text and every attribute that holds an address; TeX between `$`, `$$`, `\(` and `\[` on pages that load MathJax; elements with a `lang` of another language or the class `ignore-opencc`; and translations written in that language.
- A converted page is a version of its own: it names itself as canonical and takes part in the hreflang links.

The language switch and the reader's choice:

- The header lists every language in its own name, from `language.short` and `language.name` in each language file, with the current one marked.
- A click on it is kept in the browser's `localStorage`, or `sessionStorage` with `remember: false`. Every page opened afterwards in another language replaces itself with the chosen copy before it is drawn, so a shared link opens in the reader's language.
- Without a kept choice, only the home pages follow the browser: the first of `navigator.languages` is matched against `i18n.match`, and a browser language matching none goes to English when the site has it, otherwise to the default language. Other pages open in the language of their address. This follows Google's advice for multilingual sites, which is a separate address for each language with hreflang links and no redirect by a guessed language: crawlers usually send no language preference, so a page that redirected would be indexed in one language only. A home page that redirects is the case `x-default` is meant for.
- Crawlers are never redirected: the redirect is skipped when `navigator.webdriver` is set or the user agent contains `bot`, `crawl`, `spider`, `slurp`, `mediapartners`, `facebookexternalhit` or `preview`.
- The not-found page does not redirect, since the address it shows is the one that was not found.

### Post lists

These apply to the home page and to the archive, category and tag pages.

| Option | Default | Notes |
|---|---|---|
| `index.per_page` | `10` | Posts per home page; replaces `index_generator.per_page`; empty keeps the site's value |
| `post_list.summary` | `auto` | `auto` (description, then excerpt, then text), `description`, `excerpt`, `content` or `none` |
| `post_list.summary_length` | `120` | Characters before the ellipsis |
| `post_list.group_by_year` | `true` | `false` lists posts without year headings and puts the year in each date |
| `post_list.category`, `post_list.date` | `true`, `true` | A hidden column gives its space to the title or the category |
| `post_list.section` | `true` | Names the section before the category, as "Tech · Linux"; only with sections, and not on a section's own list |
| `post_list.thumbnail` | `false` | A thumbnail in each row; a section's `list.thumbnail` overrides it for its posts |
| `numbering.enable` | `true` | Post numbers in lists, above post titles and in the previous and next links |
| `numbering.from` | `oldest` | `oldest` or `newest` gets number 01 |

### Sections and thumbnails

A section groups categories, such as Tech, Life and Essays, and gets list pages of its own; Hexo has no such level above its categories.

```yaml
# _config.sphene.yml
sections:
  default: tech
  items:
    - key: tech
      label: {zh-CN: 技术, en: Tech}
      categories: [Linux, Windows, Databases]
    - key: life
      label: {zh-CN: 生活, en: Life}
      path: /life/
      categories: [Travel, Photography]
      list:
        thumbnail: true
      post:
        toc: {enable: false}
menu:
  home: /
  tech: {section: tech}
  life: {section: life}
  archives: /archives/
```

| Option | Default | Notes |
|---|---|---|
| `sections.default` | empty | Key of the section for posts outside every section; empty uses the first section |
| `sections.items` | empty | Sections in order; replaced whole by the site's list |
| `sections.items[].key` | required | Name used by `default`, menu entries and front-matter `section` |
| `sections.items[].label` | the key | A string or a map such as `{zh-CN: 技术, en: Tech}` |
| `sections.items[].path` | `/<key>/` | Address of the list; later pages at `<path>page/2/` and so on |
| `sections.items[].categories` | empty | Category names whose posts belong to the section |
| `sections.items[].list` | empty | `thumbnail`, `summary` and `summary_length` from `post_list`, for this section's rows in every list |
| `sections.items[].post` | empty | Any `post.*` option for this section's posts, with the same keys as `post` |
| `thumbnail.lookup` | `[front_matter, first_image]` | Sources tried in order; replaced whole by the site's list |
| `thumbnail.front_matter_keys` | `[thumbnail, cover]` | Front-matter keys tried in order by `front_matter` |
| `thumbnail.placeholder` | empty | Image for posts with none; empty shows no thumbnail for them |
| `thumbnail.ratio` | `4/3` | Width to height, e.g. `16/9`, `4:3` or `1`; the image is cropped to fill it |
| `thumbnail.size` | `96px` | Width of `right` and `left` thumbnails; narrow screens use 70% of it |
| `thumbnail.position` | `left` | `left`: between the number and the title; `right`: after the title and summary; `card`: above the row, as wide as the title column |

- Without `sections.items` the theme behaves as if this part did not exist: no section pages, no section names in lists, no thumbnails unless `post_list.thumbnail` is on.
- A post belongs to the section named by its front-matter `section`; else to the first of its categories, in front-matter order, that a section lists; else to `sections.default`.
- Mistakes are reported as warnings when the site is built: a category listed by two sections belongs to the first; a front-matter `section` that names no section is ignored; a `sections.default` that names none falls back to the first section; a menu entry that names none is left out.
- Each section gets a list at its `path` drawn with the home page template: the section's label as the title, the post count, year headings and pagination. Posts per page and their order are those of the home page; a section without posts gets no pages.
- The home page lists every post. Post numbers are counted across the whole site, so a post has the same number on the home page, its section list and its own page.
- An option for a post is read from its front-matter (`toc`, `drop_cap`, `copyright`), then from its section's `post` or `list`, then from the site and theme config. A key in a section set to an empty value turns that option off for the section, as it does in `_config.sphene.yml`.
- Thumbnails are `<img loading="lazy">` in a box of fixed ratio, with the post title as `alt`; the image link repeats the title link, so it is skipped by keyboard and screen readers. A relative front-matter path or image address is resolved against the post's address.
- With `card` the thumbnail is as wide as the title column, so a wider `ratio` such as `16/9` keeps those rows shorter.

### Page of all tags

| Option | Default | Notes |
|---|---|---|
| `tags_page.style` | `graph` | `graph`, `sphere`, `wordcloud` or `index`, described below |
| `tags_page.exclude` | empty | Tag names left off this page, e.g. `[Original, Draft]`; replaced whole by the site's list |
| `tags_page.height` | `640` | Pixels; height of the graph, sphere and word cloud on wide screens, scaled to the width on narrow ones |
| `tags_page.d3` | d3 7.9.0 on jsDelivr | Script the `graph` style draws with, e.g. on a mirror |
| `tags_page.wordcloud2` | wordcloud2.js 1.2.3 on jsDelivr | Script the `wordcloud` style draws with |

- `graph`: one circle per tag, sized by its number of posts; two tags that appear on the same post are linked. Drag a circle to move it, hover to light up its neighbours, click to open the tag.
- `sphere`: the tags on a slowly turning ball; the mouse position sets the direction and speed, and hovering a tag stops it. Written without a library.
- `wordcloud`: the tags packed into one block, a few of them upright, larger for more posts.
- `index`: the tags under their first letter, Chinese names under the initial of their pinyin, each with its number of posts; click a tag to list its posts. It needs no script.
- Every style shows a card with the tag's posts on hover. Touch screens have no hover, so there the first tap shows the card and the second opens the tag.
- The page always contains the plain list of tags. It is what readers see when scripts are off or the library cannot be loaded, and it stays in the page, out of sight, for screen readers and keyboard users, who see it again when they tab into it.
- Only this page loads a library, and only the one its style needs.

### Post pages

| Option | Default | Notes |
|---|---|---|
| `post.toc.enable` | `true` | |
| `post.toc.max_depth` | `3` | Deepest heading level listed |
| `post.toc.min_headings` | `2` | Fewer headings than this, no table of contents |
| `post.toc.numbering` | `lower-roman` | Any CSS `list-style-type` (`decimal`, `upper-alpha`, `cjk-ideographic` ...) or `none` |
| `post.toc.position` | `float` | `float`: folded above the text, with a button that opens it in a drawer; `right` or `left`: a column beside the text on wide screens, folded above the text on narrow ones |
| `post.toc.fold` | `auto` | With `float`, whether the folded table of contents starts open: `auto`, `open` (at every width) or `closed` |
| `post.toc.open_headings` | `6` | With `fold: auto`, a post with this many headings or more starts with it open on wide screens |
| `post.text_width` | empty | Widest the post and page text grows, e.g. `46rem` or `720px`; empty fills the row, or the space beside a table of contents on the right or left |
| `post.drop_cap` | `true` | Enlarged first letter when a post opens with a paragraph |
| `post.meta.layout` | `inline` | `inline`: date, reading time and counts on one line under the title, tags on the next; `column`: a column left of the text |
| `post.meta.category`, `date`, `tags` | `true` | |
| `post.meta.updated` | `false` | Shown only when `updated` falls on a later day than `date`; also controls `article:modified_time` |
| `post.reading.enable`, `counts` | `true`, `true` | Reading time, and the character and word counts under it |
| `post.reading.cjk_per_minute`, `words_per_minute` | `300`, `200` | Reading speeds for CJK characters and for words in other scripts |
| `post.nav` | `true` | Previous and next post links |
| `post.copyright.enable` | `false` | Licence notice under each post |
| `post.copyright.license`, `license_url` | CC BY-NC-SA 4.0 | |
| `post.copyright.author` | empty | Empty uses `author` from `_config.yml`; `false` leaves the line out |
| `post.copyright.link` | `true` | The post's own address |

Without `updated` in the front-matter Hexo uses the file's modification time; set `updated_option: date` in the site's `_config.yml` if file times are not meaningful.

- The `post.meta.*` and `post.reading.*` switches apply to both layouts; the category and the post number stay in the line above the title.
- With `inline`, the title, the metadata and the text start at the same left edge. `post.text_width` caps the text, e.g. `40rem`.
- Headings count for `min_headings` and `open_headings` down to `max_depth`.

With `float`, the default:

- The text takes the whole row, so a post with a table of contents is laid out like one without: about 54 Chinese characters a line at the default page width, with the edges of the text under those of the header.
- The table of contents is a folding block between the metadata and the text, at every screen width. `post.toc.fold: auto` opens it on screens 720px and wider for posts with `open_headings` or more headings; on narrower screens, for shorter posts and without scripts it starts closed.
- Once the block has scrolled out of view, a contents button appears in the corner, above the back-to-top button and drawn like it. It opens a drawer from the right with the same list and numbering, the current section marked and scrolled to the middle; the list scrolls inside the drawer when it is longer than the window.
- A click on an entry goes to that section. On wide screens the drawer stays open and follows the reader; on narrow screens, where it covers nearly the whole page, it closes.
- Escape, a click beside the drawer, its close button and a second press of the contents button close it. Opening it puts the keyboard on the current section, Tab stays inside, and closing it returns the keyboard to the section the reader went to, or else to the button.
- Without scripts the folding block still opens and closes, and there is no button.

With `right` or `left`:

- On wide screens the table of contents stands in a column beside the text. It stays in view while the post scrolls, and scrolls on its own when it is taller than the window. Narrow screens fold it above the text, closed.
- With `inline`, the text fills the space up to the column, about 40 Chinese characters a line at the default page width. A post without a table of contents, and every standalone page, lets the text take the whole row.
- With `column` and the table of contents on the left, the left column holds the metadata with the table of contents below it.

### Code, math and search

| Option | Default | Notes |
|---|---|---|
| `code.copy_button` | `true` | |
| `code.wrap` | `false` | Wrap long lines; line numbers are then drawn in front of each line |
| `mathjax.enable` | `true` | Loaded only where front-matter has `mathjax: true` |
| `mathjax.src` | MathJax 3.2.2 on jsDelivr | A MathJax 3 component such as `tex-mml-chtml.js`, e.g. on a mirror |
| `mathjax.every_page` | `false` | Load on every post and page |
| `search.enable` | `true` | Needs hexo-generator-searchdb |
| `search.hotkey` | `true` | `/` and Ctrl+K or Cmd+K open the dialog |
| `search.max_results` | `30` | |

### Typography and colour

| Option | Default | Notes |
|---|---|---|
| `fonts.web` | `true` | `false` keeps to fonts installed on the reader's device |
| `fonts.host` | `https://fonts.googleapis.com` | Any service that answers Google Fonts `css2` URLs |
| `fonts.families` | Cormorant Garamond, Inter, Noto Serif SC | Google Fonts family specs; replaced whole by the site's list |
| `fonts.serif`, `display`, `sans`, `mono` | empty | CSS `font-family` values for body text, title and numbers, labels, code |
| `style.accent`, `paper`, `ink` | `#c0261c`, `#f5f0e6`, `#1f1b18` | Accent, background and text colours |
| `style.texture` | `dots` | `dots`, a faint dot grid over the background colour, or `none` |
| `style.background_image` | empty | Image tiled over the background instead of the texture; a path under the site root or a URL |
| `style.content_width` | `1000px` | Widest the page grows; a number means pixels |

The values become CSS custom properties (`--accent`, `--paper`, `--ink`, `--paper-texture`, `--content-width`, `--font-serif` ...) in a `<style>` element after the theme stylesheet. Values containing `;`, `{`, `}`, `<`, `>`, `\` or `/*` are ignored, and so is a `background_image` address with quotes or spaces.

The colours of rules, code backgrounds, summaries and muted text are mixed from `paper` and `ink` with `color-mix()`, so setting either one recolours them too; with the defaults they come out as before. Browsers without `color-mix()` (from before 2023) keep the default shades.

### Search engines and sharing

| Option | Default | Notes |
|---|---|---|
| `seo.open_graph` | `true` | `og:*` and `article:*` tags |
| `seo.image` | empty | Share image for pages without front-matter `image` or `cover` and without an image in the text |
| `seo.twitter_card` | `summary` | `summary`, `summary_large_image` (used only when there is an image) or `false` |
| `seo.twitter_site` | empty | Account, with or without `@` |
| `verification.google`, `bing`, `baidu` | empty | `google-site-verification`, `msvalidate.01` and `baidu-site-verification` meta tags |

### Analytics and comments

| Option | Default | Notes |
|---|---|---|
| `analytics.baidu` | empty | Baidu Tongji site ID |
| `analytics.google` | empty | GA4 measurement ID `G-...`; Universal Analytics `UA-...` IDs are ignored with a warning |
| `analytics.umami.src`, `website_id` | empty | Both needed |
| `analytics.plausible.src`, `domain` | empty | Both needed |
| `comments.giscus.enable` | `false` | Needs `repo`, `repo_id` and `category_id` from [giscus.app](https://giscus.app) |
| `comments.giscus.pages` | `false` | Also on standalone pages |
| `comments.giscus.category`, `mapping`, `term`, `strict`, `reactions`, `input_position`, `theme`, `lang`, `loading` | see `_config.yml` | Passed to giscus as `data-*` attributes; empty `lang` follows the page |

### Footer

| Option | Default | Notes |
|---|---|---|
| `footer.since` | empty | First year of the copyright range |
| `footer.copyright` | empty | Name after the years; empty uses `author`, `false` hides the line |
| `footer.powered` | `true` | "Powered by Hexo · Theme Sphene" |
| `footer.social` | empty | `label: URL` map; replaced whole by the site's map |
| `footer.feed` | `false` | RSS link to the hexo-generator-feed output |
| `footer.beian.icp` | empty | ICP record number, linked to beian.miit.gov.cn |
| `footer.beian.police`, `police_code` | empty | Public security record and the digits for its link; empty `police_code` takes the digits from the text |

### Reading aids

| Option | Default | Notes |
|---|---|---|
| `back_to_top` | `true` | Appears after the first screen |
| `reading_progress` | `false` | Bar at the top of post pages |
| `image_zoom` | `true` | Click or Enter on an image in the text; images inside links or with class `no-zoom` are skipped |

### Site files

Paths are relative to the site root. Files under `source/_data/` are not published by Hexo.

| Option | Default | Notes |
|---|---|---|
| `custom.head` | empty | HTML inserted as-is at the end of `<head>`, e.g. `source/_data/head.html` |
| `custom.body_end` | empty | HTML inserted as-is before `</body>`, e.g. `source/_data/body-end.html` |
| `custom.style` | empty | Stylus or CSS appended to the theme stylesheet, e.g. `source/_data/sphene.styl`; theme mixins and custom properties are available |

Run `hexo clean` after editing the `custom.style` file: Hexo caches the stylesheet by the theme's entry file.

## Front-matter

| Key | Effect |
|---|---|
| `toc: false` / `toc: true` | Turns the table of contents off, or on when `post.toc.enable` is off |
| `drop_cap: false` / `drop_cap: true` | Turns the drop cap off, or on when `post.drop_cap` is off |
| `mathjax: true` | Loads MathJax on this page |
| `copyright: false` / `true`, `license`, `license_url` | Hides or shows the licence notice and replaces its licence |
| `comments: false` | No giscus on this page |
| `hidden_title: true` | Hides the title from view; screen readers and the `<title>` still have it |
| `description` | Summary in lists and the meta description |
| `image` or `cover` | Share image |
| `section` | Key of the section the post belongs to, whatever its categories |
| `thumbnail` or `cover` | Thumbnail in lists where the post's section shows thumbnails; the keys are set by `thumbnail.front_matter_keys` |
| `noindex: true` | `robots` meta set to `noindex`, no canonical link |
| `lang` | Interface language of the page; with `i18n.enable`, the language the text is written in, while the address decides the interface |
| `translation` | With `lang`, makes the post the translation of the post named here; see [Languages](#languages) |

## Notes at the end of a post

Mark short notes that close a post, such as its own address, where it was reposted from or a copyright line, with the `source-note` class:

```html
<hr>
<p class="source-note">本文地址：<a href="https://example.com/post/">https://example.com/post/</a></p>
<p class="source-note">转载自：<a href="https://example.org/original/">Original title</a></p>
```

They are set in small sans-serif type in the muted colour, with a faint underline under links that turns to the accent colour on hover. A rule just before the first note is drawn fainter, with more space above it, and consecutive notes sit close together.

## Pages

| Page | Source file | Front-matter |
|---|---|---|
| All tags | `source/tags/index.md` | `type: tags` or `layout: tags` |
| All categories | `source/categories/index.md` | `type: categories` or `layout: categories` |
| About | `source/about/index.md` | none |
| Not found | `source/404.md`, or another page with `permalink: /404.html` | none for `404.md`; `layout: 404` also works |

Tags and categories are sorted with names in Latin letters, digits and symbols first, then CJK names in the page language's order (pinyin for `zh-CN`).

## Plugins

| Feature | Plugin | Site configuration |
|---|---|---|
| Search | hexo-generator-searchdb | `search: { path: search.xml, field: post, format: html }`; with `i18n.enable` the theme writes the index of each other language |
| Converted languages | opencc-js | `npm install opencc-js` in the site, for `i18n.convert` |
| RSS link in `<head>` | hexo-generator-feed | added automatically when the plugin is installed |
| Pages | hexo-generator-index, -archive, -category, -tag | Section lists come from the theme itself |

Code highlighting works with `highlight.hljs` on or off.

## Dates and time zones

- Front-matter dates are read in the site's `timezone`, or in the build machine's zone when `timezone` is empty; Sphene shows every date, `datetime` attribute and year heading in that same zone.
- hexo-generator-archive always assigns posts to its year and month pages in the build machine's zone.
- `db.json` keeps the dates parsed by the previous build, so run `hexo clean` after building on a machine in another zone.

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

## License

[BSD 3-Clause](LICENSE)

The page of all tags loads, at the reader's end and only for the style that needs it, [d3](https://d3js.org/) (ISC licence, copyright Mike Bostock) for `graph` and [wordcloud2.js](https://github.com/timdream/wordcloud2.js) (MIT licence, copyright Timothy Guan-tin Chien) for `wordcloud`. Neither is copied into this package.
