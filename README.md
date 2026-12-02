# Sphene

English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md)

A paper-toned, typography-first theme for [Hexo](https://hexo.io/).

[Demo](https://xnerv.wang/en/) · [Configuration](docs/configuration.md) · [Contributing](CONTRIBUTING.md)

<p>
<img src="screenshots/home-en.webp" width="74%" alt="The home page of the demo site on a computer">
<img src="screenshots/mobile-en.webp" width="22%" alt="The home page of the demo site on a phone">
</p>

## Features

- Numbered post lists grouped by year on the home, archive, category and tag pages
- Sections that group categories, each with its own list, menu entry and thumbnails
- A page of all tags drawn as a graph, a sphere, a word cloud or an index
- A table of contents beside the text or in a drawer, marking the section being read
- Local search, code copy buttons and MathJax on demand
- Back-to-top button, reading progress bar and click-to-enlarge images, written without libraries
- Simplified Chinese, Traditional Chinese and English, with translated posts, OpenCC conversion and a language switch
- Open Graph tags, site verification, analytics and giscus comments, all off until configured

## Installation

Requires Hexo 8 and Node.js 20.19 or a later 20.x, or 22.12 or later.

```sh
npm install hexo-theme-sphene
```

Or from git, in which case the site installs the renderer itself:

```sh
git clone https://github.com/xnervwang/hexo-theme-sphene themes/sphene
npm install hexo-renderer-stylus
```

Then in the site's `_config.yml`:

```yaml
theme: sphene
```

## Configuration

Put overrides in `_config.sphene.yml` at the site root; do not edit the theme's [`_config.yml`](_config.yml), which lists every option with a comment.
Every option, front-matter key and page type is described in [docs/configuration.md](docs/configuration.md).

## License

[BSD 3-Clause](LICENSE)

The page of all tags loads, at the reader's end and only for the style that needs it, [d3](https://d3js.org/) (ISC licence, copyright Mike Bostock) for `graph` and [wordcloud2.js](https://github.com/timdream/wordcloud2.js) (MIT licence, copyright Timothy Guan-tin Chien) for `wordcloud`. Neither is copied into this package.
