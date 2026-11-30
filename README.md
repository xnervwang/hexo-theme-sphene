# Sphene

A paper-toned, typography-first theme for [Hexo](https://hexo.io/).

- Year-grouped, numbered post index on the home, archive, category and tag pages
- Post pages with a metadata column, a drop cap and a table of contents that follows the reader
- Local search, code copy buttons, MathJax on demand
- Chinese and English interface text

## Requirements

- Hexo 8 and Node.js 20.19 or later
- Templates use the Nunjucks renderer built into Hexo; nothing to install
- Styles need [hexo-renderer-stylus](https://github.com/hexojs/hexo-renderer-stylus)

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

Put overrides in `_config.sphene.yml` at the site root. Every option is listed, with a comment, in [`_config.yml`](_config.yml).

| Option | Default | Notes |
|---|---|---|
| `logo` | empty | Image shown left of the site title |
| `menu` | home, categories, archives, about | A `menu` in `_config.sphene.yml` replaces the whole list, so it also sets the order |
| `per_page` | `10` | Posts per home page; replaces `index_generator.per_page` |
| `fonts.web` | `true` | `false` keeps to fonts installed on the reader's device |
| `fonts.host` | `https://fonts.googleapis.com` | Any service that answers Google Fonts `css2` URLs |
| `favicon.*` | files at the site root | `favicon.ico`, `favicon-32x32.png`, `favicon-16x16.png`, `favicon.png` (Apple touch icon) |
| `google_site_verification` | empty | Content of the `google-site-verification` meta tag |
| `baidu_analytics` | empty | Baidu Tongji site ID |
| `toc.enable`, `toc.max_depth` | `true`, `3` | Front-matter `toc: false` turns it off for one post |
| `reading.*` | `300`, `200` | CJK characters and other words read per minute |
| `search` | `true` | Needs hexo-generator-searchdb |
| `copy_button` | `true` | |
| `mathjax` | MathJax 3 on jsDelivr | Loaded only where front-matter has `mathjax: true` |
| `footer.since`, `footer.powered` | empty, `true` | |

Interface text lives in `languages/zh-CN.yml` and `languages/en.yml`. A page's language comes from its front-matter `lang`, then from Hexo's `i18n_dir`, then from the first entry of the site's `language`.

## Pages

| Page | Source file | Front-matter |
|---|---|---|
| All tags | `source/tags/index.md` | `type: tags` or `layout: tags` |
| All categories | `source/categories/index.md` | `type: categories` or `layout: categories` |
| About | `source/about/index.md` | none |
| Not found | `source/404.md`, or another page with `permalink: /404.html` | none for `404.md`; `layout: 404` also works |

## Plugins

| Feature | Plugin | Site configuration |
|---|---|---|
| Search | hexo-generator-searchdb | `search: { path: search.xml, field: post, format: html }` |
| RSS link in `<head>` | hexo-generator-feed | added automatically when the plugin is installed |
| Pages | hexo-generator-index, -archive, -category, -tag | |

Code highlighting works with `highlight.hljs` on or off.

## Development

Hexo caches the rendered stylesheet by the entry file only, so after editing a `source/css/_*.styl` partial run `hexo clean` before `hexo generate`.

## License

[BSD 3-Clause](LICENSE)
