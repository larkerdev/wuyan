# 悟言

一个可以随手翻的为人处世准则站。63 则，性质轴七类、场景轴七类、阶段轴五段，每则配一个虚构故事和 2～3 条可执行动作。

纯静态目录，根目录即发布目录：GitHub Pages / Cloudflare Pages 都直接指向根目录。站点按页拆开：首页（index.html）→ 全部准则（all.html）→ 三个视角总览（cats / scenes / stages.html）→ 19 个分类页（cat/ scene/ stage/ 各一页一类）→ 详情（detail/<no>.html，每则一页）。所有页面共用一套吸顶站点头部（logo + 站名 + 导航「首页 ｜ 分类▾ ｜ 在读 ｜ 推荐 ｜ 关于」+ 搜索 + 一个主题入口），「分类」点开是两级菜单：左栏选角度（性质 / 场景 / 年龄），右栏是该角度下的分类（首行总览 + 各类带条数）；`data.js` 是唯一内容源。详情页可朗读（浏览器自带语音合成，逐段高亮、可连播）；打印有三条路：单则、全部清单、小册子版（A4 约 27 页，可装订）。

## 目录

```
悟言/                    仓库根目录＝发布目录
├── index.html           首页：引语 + 统计 + 三个视角入口 + 三则推荐（由生成器产出）
├── all.html             全部准则：63 则按性质分组 + 侧栏联动 + 搜索结果页（?q=）
├── book.html            小册子版：封面 + 目录 + 63 则连排，A4 打印约 27 页可直接装订
├── cats.html            视角总览：按性质（七类）
├── scenes.html          视角总览：按场景（七类）
├── stages.html          视角总览：按阶段（五段人生）
├── cat/                 分类页 ×7（speech / heart / bound / temper / integrity / relation / work）
├── scene/               分类页 ×7（campus / work / home / friend / daily / online / self）
├── stage/               分类页 ×5（school / college / career / family / elder）
├── detail/              详情页 ×63：detail/<no>.html，每则一个独立页面（由生成器产出）
├── sitemap.xml          全站收录清单（91 条 URL：28 个静态页 + 63 条详情，由生成器产出；不含 detail.html 兼容入口与 404）
├── detail.html          兼容入口：detail.html?no=12 仍可打开（noindex），正文改由 detail/<no>.html 承载
├── about.html           关于页
├── assets/
│   ├── style.css        全站共用样式（含分类页、视角总览、浮动朗读按钮、段落高亮与打印样式）
│   ├── fonts/           自托管字体子集 ×3：noto-serif-sc-400 / noto-serif-sc-600 / noto-sans-sc-400（woff2，合计 824KB）
│   ├── wuyan.js         共享层：数据整理 + 主题切换（单入口面板）+ 头部搜索跳转 + 子菜单展开 + 在读/计划本机记录
│   └── detail.js        详情页脚本：朗读（分段/高亮/连播）+ 标记在读/计划 + 复制链接 + 上下则键盘（静态页与兼容入口共用）
├── data.js              数据层：分类、63 则条目、场景与阶段标签、怎么做（唯一内容源）
├── tools/
│   ├── make-pages.js    页面生成器：读 data.js，产出首页 / 全部 / 三总览 / 22 分类页 / 63 个详情页 / sitemap（Node 内置模块，无依赖）
│   ├── subset-fonts.sh  字体子集脚本：改内容后重跑，把 Noto Serif/Sans SC 裁成 assets/fonts/ 下的 woff2
│   └── og.html          社交站卡版式源（1200×630）
├── 404.html             找不到页面时的兜底页，带「回首页」
├── robots.txt           允许收录，并指向 sitemap.xml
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

`data.js` 里加一条要改三处：`ENTRIES` 加对象、`SCENE_OF` 加场景、`TODO_OF` 加动作（后两处都以**标题**为键，改标题必须同步；阶段标签走 `STAGE_OF`，同理）。

改完跑一次生成器，把页面刷出来：

```bash
node tools/make-pages.js      # 产出 28 个静态页（含 19 个分类页与 3 个总览页）+ 63 个详情页 + sitemap.xml
```

编号、条数、分类计数、搜索、分类页数量、头部三个下拉菜单与 sitemap 都由数据自动算；详情 / 关于 / 404 三张手写页的 `<nav class="mainnav">` 也会在每次生成时被同一份菜单覆盖，不用手改。新增一个分类 = 在 `CATS / SCENES / STAGES` 里加一项，生成器会多出一页并接到总览页与 chips 导航上；`detail.html`、`about.html`、`404.html` 是手写页，不受生成器影响。

## 发布

### GitHub Pages（主，已上线）

- 仓库：https://github.com/larkerdev/wuyan （归属 larkerdev，`main` 分支，发布源 `/ (root)`）
- 站点：https://wuyan.ximyan.com/ （自有域名，GitHub Pages 托管；`larkerdev.github.io/wuyan` 为源地址，设置自定义域名后会跳转）
- 协作：penship2026 以 collaborator（Write）身份加入，推送需先接受邀请

推送（仓库内已配 larkerdev 令牌，凭据存在 `.git/` 内，不进提交）：

```bash
git add -A && git commit -m "改了什么"
git push origin main
```

自有域名（已生效）：根目录 `CNAME` 内容是 `wuyan.ximyan.com`，DNS 侧已把 `wuyan` 指向 GitHub Pages（解析落在 185.199.108～111.153 这一组，与 `larkerdev.github.io` 同池）。证书由 GitHub Pages 自动签发（Let's Encrypt）。**`Enforce HTTPS` 需在仓库 Settings → Pages 手动勾选一次**——GitHub API 的 `PUT/POST /repos/{owner}/{repo}/pages` 对现有 PAT 返回 404 / 409（缺 Pages 写权限），脚本改不了；不勾也能用 https 访问，只是 `http://` 不会自动跳转。换域名时只需改生成器顶部的 `SITE` 常量（`HOST` 自动派生）、`CNAME`、`robots.txt`，再 `node tools/make-pages.js`。

自查一条命令（改了域名或怀疑没生效时）：

```bash
curl -sI https://wuyan.ximyan.com/ | head -3   # 只看状态码；301/200 都算通，503 多半是中间代理
```

### 豆包云应用（备用预览入口）

```bash
lark-cli apps +deploy --file-path ./index.html --app-id app_17mtsjaq40j
```

线上地址：https://lcnkmot4hdw5.doubao.link/app/app_17mtsjaq40j

## 云盘归档

飞书云盘「想法创意 / 悟言」：https://my.feishu.cn/drive/folder/NG7FfRXZrlCYOjdgILDcBRfh6Fc

云盘与本地同构：根目录为 `data.js` + `README.md`；`docs/` 为四份文档。云盘的 `data.js` 是内容快照（方便在云端直接看数据），**唯一权威源仍是仓库里的 `data.js`**，改内容请改仓库并重生成，再覆盖这份快照。

## 本地预览

直接双击 `index.html` 即可；因为数据用 `<script src>` 引入而不是 fetch，`file://` 下也能正常显示。也可以在根目录跑 `python3 -m http.server 8000` 后用 `http://localhost:8000` 看，和线上行为一致。

在读 / 推荐：`reading.html`（本机标记为在读的准则）、`recommend.html`（5 组 18 则编排读法 + 我的计划）。两者数据只存浏览器 `localStorage["wuyan.v1"]`，不联网。

## 字体维护

站内字体为自托管子集（`assets/fonts/`），不依赖任何外部 CDN：

- `noto-serif-sc-400.woff2`（承担 400/500）、`noto-serif-sc-600.woff2`（承担 600/700）、`noto-sans-sc-400.woff2`（承担 300/400/500）
- 字符集取自全部页面与脚本的实际用字。**新增条目或改写文案后要重跑一次子集**，否则新出现的字会回落系统字体：

```bash
bash tools/subset-fonts.sh   # 先 pip install fonttools brotli
node tools/make-pages.js
```
