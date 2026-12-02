# Sphene

[English](README.md) · 简体中文 · [繁體中文](README.zh-TW.md)

一个 [Hexo](https://hexo.io/) 主题，色调像纸张，排版优先。

[演示](https://xnerv.wang) · [配置说明（英文）](docs/configuration.md) · [参与开发（英文）](CONTRIBUTING.md)

<p>
<img src="screenshots/home-zh-CN.webp" width="74%" alt="演示站点在电脑上的首页">
<img src="screenshots/mobile-zh-CN.webp" width="22%" alt="演示站点在手机上的首页">
</p>

## 功能特性

- 首页、归档页、分类页和标签页上的文章列表带编号，并按年份分组
- 用栏目把分类归成组，每个栏目有自己的列表、菜单项和缩略图
- 全部标签页面可以用关系图、球体、词云或索引来呈现
- 目录可以放在正文旁边，也可以收进抽屉，并标出正在读的小节
- 本地搜索、代码块的复制按钮，以及按需加载的 MathJax
- 回到顶部按钮、阅读进度条和点击放大图片，都是自己写的，没用库
- 支持简体中文、繁体中文和英文，文章可以附译文，也能用 OpenCC 转换，页面上能切换语言
- Open Graph 标签、站点验证、访问统计和 giscus 评论，配置之前都不启用

## 安装

需要 Hexo 8；Node.js 要 20.19 以上的 20.x，或 22.12 以上。

```sh
npm install hexo-theme-sphene
```

也可以用 git 装，这时渲染器要在站点里自己装：

```sh
git clone https://github.com/xnervwang/hexo-theme-sphene themes/sphene
npm install hexo-renderer-stylus
```

然后在站点的 `_config.yml` 里设置：

```yaml
theme: sphene
```

## 配置

要改的选项写在站点根目录的 `_config.sphene.yml` 里；不要直接改主题自带的 [`_config.yml`](_config.yml)，它列出了全部选项，每项都带注释。
[docs/configuration.md](docs/configuration.md) 是英文文档，里面说明了所有选项、front-matter 键和页面类型。

## 许可证

[BSD 3-Clause](LICENSE)

全部标签页面会在读者的浏览器中加载 [d3](https://d3js.org/)（ISC 许可证，版权人 Mike Bostock）和 [wordcloud2.js](https://github.com/timdream/wordcloud2.js)（MIT 许可证，版权人 Timothy Guan-tin Chien），但各自只在需要它的样式下才加载：`graph` 样式用 d3，`wordcloud` 样式用 wordcloud2.js。这两个库的代码都没有放进本包。
