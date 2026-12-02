# Sphene

[English](README.md) · [简体中文](README.zh-CN.md) · 繁體中文

一個 [Hexo](https://hexo.io/) 主題，色調像紙張，排版優先。

[演示](https://xnerv.wang/zh-tw/) · [配置說明（英文）](docs/configuration.md) · [參與開發（英文）](CONTRIBUTING.md)

<p>
<img src="screenshots/home-zh-TW.webp" width="74%" alt="演示站點在電腦上的首頁">
<img src="screenshots/mobile-zh-TW.webp" width="22%" alt="演示站點在手機上的首頁">
</p>

## 功能特性

- 首頁、歸檔頁、分類頁和標籤頁上的文章列表帶編號，並按年份分組
- 用欄目把分類歸成組，每個欄目有自己的列表、選單項和縮圖
- 全部標籤頁面可以用關係圖、球體、詞雲或索引來呈現
- 目錄可以放在正文旁邊，也可以收進抽屜，並標出正在讀的小節
- 本地搜尋、程式碼塊的複製按鈕，以及按需載入的 MathJax
- 回到頂部按鈕、閱讀進度條和點選放大圖片，都是自己寫的，沒用庫
- 支援簡體中文、繁體中文和英文，文章可以附譯文，也能用 OpenCC 轉換，頁面上能切換語言
- Open Graph 標籤、站點驗證、訪問統計和 giscus 評論，配置之前都不啟用

## 安裝

需要 Hexo 8；Node.js 要 20.19 以上的 20.x，或 22.12 以上。

```sh
npm install hexo-theme-sphene
```

也可以用 git 裝，這時渲染器要在站點裡自己裝：

```sh
git clone https://github.com/xnervwang/hexo-theme-sphene themes/sphene
npm install hexo-renderer-stylus
```

然後在站點的 `_config.yml` 裡設定：

```yaml
theme: sphene
```

## 配置

要改的選項寫在站點根目錄的 `_config.sphene.yml` 裡；不要直接改主題自帶的 [`_config.yml`](_config.yml)，它列出了全部選項，每項都帶註釋。
[docs/configuration.md](docs/configuration.md) 是英文文件，裡面說明了所有選項、front-matter 鍵和頁面型別。

## 許可證

[BSD 3-Clause](LICENSE)

全部標籤頁面會在讀者的瀏覽器中載入 [d3](https://d3js.org/)（ISC 許可證，版權人 Mike Bostock）和 [wordcloud2.js](https://github.com/timdream/wordcloud2.js)（MIT 許可證，版權人 Timothy Guan-tin Chien），但各自只在需要它的樣式下才載入：`graph` 樣式用 d3，`wordcloud` 樣式用 wordcloud2.js。這兩個庫的程式碼都沒有放進本包。
