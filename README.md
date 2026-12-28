# 悟言

一个可以随手翻的为人处世准则站。50 则，性质轴七类、场景轴七类、阶段轴五段，每则配一个虚构故事和 2～3 条可执行动作。

纯静态目录，根目录即发布目录：GitHub Pages / Cloudflare Pages 都直接指向根目录。列表、详情、凡例是三个独立页面，共用一套吸顶站点头部（logo + 站名 + 站点级导航「全部准则 / 凡例」+ 搜索 + 主题，分类导航留在页内）；详情页地址 `detail.html?no=12`，`data.js` 是唯一内容源。详情页可朗读（浏览器自带语音合成，逐段高亮、可连播）。

## 目录

```
悟言/                    仓库根目录＝发布目录
├── index.html           列表页：首屏 + 视角切换 + 分类列表 + 搜索
├── detail.html          详情页：detail.html?no=12 一页一则，顶部吸顶导航 + 右下角浮动朗读按钮（含进度环与设置条）
├── about.html           凡例页
├── assets/
│   ├── style.css        三页共用的全部样式（含浮动朗读按钮与段落高亮）
│   └── wuyan.js         共享层：数据整理 + 主题切换
├── data.js              数据层：分类、50 则条目、场景标签、怎么做（唯一内容源）
├── 404.html             找不到页面时的兜底页，带「回首页」
├── robots.txt           允许收录（多页静态站，未配 sitemap）
├── .nojekyll            跳过后处理，避免静态资源被 Jekyll 处理
├── .gitignore           忽略系统与编辑器杂物
├── docs/                四份独立文档，各管一件事（不参与发布，只是仓库里的档案）
│   ├── 需求文档.md      要建什么：信息架构、页面结构、交互与数据规范、内容与视觉规范
│   ├── 创作记录.md      怎么做的：需求起点、七步创作路线、方法与卡点、自媒体（小红书）文案素材、50 条清单
│   ├── 变更记录.md      改了什么：版本节奏、CR-01～CR-20 变更清单与详情、待处理项
│   └── 评审记录.md      问题在哪：三轮评审的 P0/P1/P2 清单与处理状态
└── README.md
```

> 为什么源码放根目录：这个仓库唯一用途就是托管这个站，Pages 的发布源设为根目录（main / 根目录），根目录必须有 `index.html`。`docs/` 是纯 .md 档案，不会被当作站点内容访问。

## 改内容只动一个文件

`data.js` 里加一条要改三处：`ENTRIES` 加对象、`SCENE_OF` 加场景、`TODO_OF` 加动作（后两处都以**标题**为键，改标题必须同步）。编号、条数、分类计数、搜索会自动算。

## 发布

### GitHub Pages（主，已上线）

- 仓库：https://github.com/larkerdev/wuyan （归属 larkerdev，`main` 分支，发布源 `/ (root)`）
- 站点：https://larkerdev.github.io/wuyan/
- 协作：penship2026 以 collaborator（Write）身份加入，推送需先接受邀请

推送（仓库内已配 larkerdev 令牌，凭据存在 `.git/` 内，不进提交）：

```bash
git add -A && git commit -m "改了什么"
git push origin main
```

绑定自有域名：根目录加 `CNAME`（只写域名，如 `wuyan.example.com`），DNS 加 CNAME 指向 `larkerdev.github.io`。

### 豆包云应用（备用预览入口）

```bash
lark-cli apps +deploy --file-path ./index.html --app-id app_17mtsjaq40j
```

线上地址：https://lcnkmot4hdw5.doubao.link/app/app_17mtsjaq40j

## 云盘归档

飞书云盘「想法创意 / 悟言」：https://my.feishu.cn/drive/folder/NG7FfRXZrlCYOjdgILDcBRfh6Fc

云盘与本地同构：根目录为 `data.js` + `README.md`（网页本体以发布应用形式在线，源文件在 GitHub 仓库）；`docs/` 为四份文档。

## 本地预览

直接双击 `index.html` 即可；因为数据用 `<script src>` 引入而不是 fetch，`file://` 下也能正常显示。也可以在根目录跑 `python3 -m http.server 8000` 后用 `http://localhost:8000` 看，和线上行为一致。
