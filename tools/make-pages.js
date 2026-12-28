/* 悟言 · 静态页面生成器
   从 data.js 生成：首页、全部准则、三个视角总览页、每类一页（性质 7 / 场景 7 / 阶段 5）、sitemap。
   用法：node tools/make-pages.js
   注意：详情页已静态化，每则一个 detail/<no>.html；detail.html?no=N 作为兼容入口保留。 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const LOGOS = require("../assets/logos.js");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://wuyan.ximyan.com";
const HOST = SITE.replace(/^https?:\/\//, "");

/* ---------- 读数据 ---------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, "data.js"), "utf8"), sandbox);
const D = sandbox.window.WUYAN_DATA;
const CATS = D.CATS, ENTRIES = D.ENTRIES, SCENES = D.SCENES, STAGES = D.STAGES;
const SCENE_OF = D.SCENE_OF, STAGE_OF = D.STAGE_OF, TODO_OF = D.TODO_OF;

const SCENE_NAME = {}; SCENES.forEach(s => SCENE_NAME[s.id] = s.name);
const STAGE_NAME = {}; STAGES.forEach(s => STAGE_NAME[s.id] = s.name);
ENTRIES.forEach((e, i) => {
  e.no = i + 1;
  e.pad = String(i + 1).padStart(2, "0");
  e.catName = (CATS.find(c => c.id === e.cat) || {}).name || "";
  e.scenes = (SCENE_OF[e.title] || []).slice();
  e.stages = (STAGE_OF[e.title] || []).slice();
  e.sceneNames = e.scenes.map(id => SCENE_NAME[id]);
  e.stageNames = e.stages.map(id => STAGE_NAME[id]);
  e.todo = (TODO_OF[e.title] || []).slice();
});

/* ---------- 轴 ---------- */
const AXES = [
  { id: "cat",   dir: "cat",   file: "cats.html",   label: "按性质", name: "七类性质", one: "类性质",
    lede: "性质回答「这是什么道理」。一条准则只归一类，看到类名，就知道它管的是说话、待人、边界、情绪、立身、往来还是共事。",
    src: CATS,   member: (e, c) => e.cat === c.id },
  { id: "scene", dir: "scene", file: "scenes.html", label: "按场景", name: "七类场景", one: "类场景",
    lede: "场景回答「在哪里用得上」。一条准则可以落在多个场景里，所以各场景条数相加大于总数，这是有意的重复。",
    src: SCENES, member: (e, c) => e.scenes.includes(c.id) },
  { id: "stage", dir: "stage", file: "stages.html", label: "按阶段", name: "五个人生阶段", one: "个阶段",
    lede: "阶段回答「哪一段最该先学会」。同一句话，在学生时代、刚工作时、成家以后，用法不一样。",
    src: STAGES, member: (e, c) => e.stages.includes(c.id) }
];
const AX = {}; AXES.forEach(a => AX[a.id] = a);

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const listOf = axis => ENTRIES.filter(e => AX[axis].member(e, null) || true); // 占位，实际按组过滤
function groupEntries(axis, g) {
  return ENTRIES.filter(e => AX[axis].member(e, g));
}

/* ---------- 公共片段 ---------- */
function head(o) {
  const root = o.root || "./";
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="paper">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${o.path === "index.html" ? SITE + "/" : SITE + "/" + o.path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="悟言">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE}/${o.path}">
<meta property="og:image" content="${SITE}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="悟言 · 为人处世 ${ENTRIES.length} 则与故事">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${SITE}/assets/og.png">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='8' fill='%23a63d2f'/%3E%3Ctext x='20' y='28' text-anchor='middle' font-size='22' font-family='serif' fill='%23fff8ec'%3E悟%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body data-root="${root}"${o.bodyAttrs || ""}>
<a class="skip" href="#main">跳到正文</a>
`;
}

/* ---------- 头部设置：主题 / Logo / 站名，一个入口 ---------- */
function settingsPanel(){
  const themeItems = [
    ["paper", "p", "素纸"], ["celadon", "c", "青瓷"], ["amber", "a", "暖棕"], ["night", "n", "夜读"]
  ].map(([id, cls, name], i) =>
    `        <button class="tp" type="button" data-theme-btn="${id}" aria-pressed="${i === 0 ? "true" : "false"}"><i class="tp-swatch ${cls}" aria-hidden="true"></i>${name}</button>`
  ).join("");
  const logoItems = LOGOS.map((l, i) =>
    `        <button type="button" data-logo-btn="${l.id}" aria-pressed="${i === 0 ? "true" : "false"}" title="${l.name}" aria-label="Logo：${l.name}">${l.svg}</button>`
  ).join("");
  return `<div class="setwrap" data-settings>
      <button class="set-btn" type="button" aria-expanded="false" aria-controls="setMenu" aria-label="设置：主题、Logo、站名" title="设置">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.9v2.6M12 18.5v2.6M2.9 12h2.6M18.5 12h2.6M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      </button>
      <div class="set-menu" id="setMenu" role="dialog" aria-label="设置">
        <section class="set-sec">
          <p class="set-h">主题</p>
          <div class="set-themes">
${themeItems}
          </div>
        </section>
        <section class="set-sec">
          <p class="set-h">Logo</p>
          <div class="set-logos">
${logoItems}
          </div>
          <p class="set-note" data-logo-note>${LOGOS[0].name}</p>
        </section>
        <section class="set-sec">
          <p class="set-h">站名</p>
          <div class="set-name">
            <input class="set-input" type="text" maxlength="8" value="悟言" aria-label="网站名称" placeholder="悟言" autocomplete="off">
            <button class="set-apply" type="button">应用</button>
          </div>
          <p class="set-tip">以上三项都只存在这台设备的浏览器里：换设备、换浏览器或清缓存后回到默认；不影响别人看到的站名与外观。</p>
        </section>
      </div>
    </div>`;
}

/* ---------- 头部：一个「分类」入口，内含性质 / 场景 / 年龄三组 ---------- */
const NAVGROUPS = [
  { id: "cat",   file: "cats.html",   title: "按性质 · 七类", src: () => CATS },
  { id: "scene", file: "scenes.html", title: "按场景 · 七类", src: () => SCENES },
  { id: "stage", file: "stages.html", title: "按年龄 · 五段", src: () => STAGES }
];
function navMenus(root, active){
  const onAxis = (active === "cat" || active === "scene" || active === "stage") ? active : "cat";
  const on = (active === "cat" || active === "scene" || active === "stage") ? " on" : "";

  const rail = NAVGROUPS.map(g => {
    const sel = g.id === onAxis;
    return `        <button class="rail-item${sel ? " on" : ""}" type="button" role="tab"
          aria-selected="${sel}" aria-controls="pane-${g.id}" data-rail="${g.id}">
          <span>${g.title.split(" · ")[0]}</span><i>${g.title.split(" · ")[1]}</i>
        </button>`;
  }).join("\n");

  const panes = NAVGROUPS.map(g => {
    const items = g.src().map(c => {
      const n = ENTRIES.filter(e => g.id === "cat" ? e.cat === c.id
        : g.id === "scene" ? e.scenes.includes(c.id) : e.stages.includes(c.id)).length;
      return `<a role="menuitem" href="${root}${g.id}/${c.id}.html">${esc(c.name)}<span class="n">${n}</span></a>`;
    }).join("");
    return `      <div class="split-pane${g.id === onAxis ? " on" : ""}" id="pane-${g.id}" role="tabpanel" data-pane="${g.id}">
        <a class="pane-all" role="menuitem" href="${root}${g.file}">${g.title}<i>总览 ›</i></a>
${items}
      </div>`;
  }).join("\n");

  return `    <div class="navdrop navdrop-wide" data-drop data-axis="${onAxis}">
      <button class="navdrop-btn${on}" type="button" aria-expanded="false" aria-controls="drop-all">
        <span class="lg">分类</span><span class="sm">分类</span><i class="caret" aria-hidden="true"></i>
      </button>
      <div class="navdrop-menu wide split" id="drop-all">
        <div class="split-rail" role="tablist" aria-label="选择分类角度">
${rail}
        </div>
        <div class="split-panes">
${panes}
        </div>
      </div>
    </div>`;
}

function header(root, active) {
  const onHome = (active === "" || active === "home") ? ' class="on" aria-current="page"' : "";
  const onRead = active === "reading" ? ' class="on" aria-current="page"' : "";
  const onPlan = active === "plan" ? ' class="on" aria-current="page"' : "";
  const onAbout = active === "about" ? ' class="on" aria-current="page"' : "";
  return `<header class="top">
  <a class="brand" href="${root}index.html" aria-label="悟言 首页">
    <span class="seal">悟</span>
    <span class="brand-txt">
      <span class="brand-name">悟言</span>
      <span class="brand-sub">为人处世 · ${ENTRIES.length} 则与故事</span>
    </span>
  </a>
  <nav class="mainnav" aria-label="站点导航">
    <a href="${root}index.html"${onHome}><span class="lg">首页</span><span class="sm">首页</span></a>
${navMenus(root, active)}
    <a href="${root}reading.html"${onRead}><span class="lg">在读</span><span class="sm">在读</span></a>
    <a href="${root}recommend.html"${onPlan}><span class="lg">推荐</span><span class="sm">推荐</span></a>
    <a href="${root}about.html"${onAbout}><span class="lg">关于</span><span class="sm">关于</span></a>
  </nav>
  <div class="top-right">
    <button class="search-toggle" id="searchToggle" aria-label="搜索准则" aria-expanded="false" aria-controls="searchBox">
      <svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.4"/><path d="M11 11l3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </button>
    <label class="search" id="searchBox">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.4"/><path d="M11 11l3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      <input id="q" type="search" placeholder="搜准则或故事" autocomplete="off" aria-label="搜索准则">
    </label>
    ${settingsPanel()}
  </div>
</header>
`;
}

function footer(root) {
  return `<footer class="foot">
  <div class="fseal"><i class="fseal-mark">悟</i><span class="foot-brand">悟言</span></div>
  <div class="foot-note">故事皆为原创虚构，供自省参考 · <a href="${root}about.html" class="foot-link">关于</a> · <a href="${root}all.html" class="foot-link">全部 ${ENTRIES.length} 则</a> · <a href="${root}book.html" class="foot-link">小册子</a></div>
</footer>
`;
}

const SCRIPTS = (root) => `<script src="${root}data.js"></script>
<script src="${root}assets/logos.js"></script>
<script src="${root}assets/wuyan.js"></script>
`;

function tagsHTML(e, axis) {
  let out = "";
  if (axis !== "cat") out += `<span class="tg tg-cat">${esc(e.catName)}</span>`;
  if (axis !== "scene") e.sceneNames.forEach(n => out += `<span class="tg">${esc(n)}</span>`);
  if (axis !== "stage") out += `<span class="tg tg-stage">${esc(e.stageNames[0] || "")}</span>`;
  return out;
}

function entryHTML(e, idx, axis, root) {
  return `<a class="entry" href="${root}detail/${e.no}.html">
  <span class="idx">${String(idx + 1).padStart(2, "0")}</span>
  <span class="body"><h3>${esc(e.title)}</h3><p class="gist">${esc(e.gist)}</p>
  <span class="tgs">${tagsHTML(e, axis)}</span></span>
  <span class="more">读故事 ›</span>
</a>`;
}

/* ---------- 分类页 ---------- */
function catPage(axisId, g, idx) {
  const ax = AX[axisId];
  const list = groupEntries(axisId, g);
  const siblings = ax.src;
  const prev = siblings[idx - 1], next = siblings[idx + 1];
  const root = "../";
  const pagePath = `${ax.dir}/${g.id}.html`;
  const title = `${g.name} · ${ax.label} · 悟言`;
  const desc = `${ax.label}「${g.name}」共 ${list.length} 则：${g.desc}`;

  const chips = siblings.map(c =>
    `<a class="chip${c.id === g.id ? " on" : ""}" href="${root}${ax.dir}/${c.id}.html">${esc(c.name)}<span class="n">${groupEntries(axisId, c).length}</span></a>`
  ).join("");

  return head({ title, desc, path: pagePath, root }) + header(root, axisId) + `
<main class="page" id="main">
  <nav class="crumb" aria-label="位置">
    <a href="${root}index.html">悟言</a><span>/</span><a href="${root}${ax.file}">${ax.label}</a><span>/</span><em>${esc(g.name)}</em>
  </nav>

  <header class="cat-hero page-hero">
    <span class="cat-seal big">${esc(g.seal)}</span>
    <div>
      <p class="eyebrow">${ax.label} · ${ax.name}</p>
      <h1>${esc(g.name)}</h1>
      <p class="cat-lede">${esc(g.desc)}</p>
      <p class="cat-meta">本组 ${list.length} 则${axisId === "cat" ? "" : ` · 一条准则可同时属于多个${axisId === "scene" ? "场景" : "阶段"}`} · 第 ${idx + 1} / ${siblings.length} 组</p>
    </div>
  </header>

  <div class="entries">
    ${list.map((e, i) => entryHTML(e, i, axisId, root)).join("\n")}
  </div>

  <nav class="chips" aria-label="${ax.label}的其他分组">${chips}</nav>

  <nav class="pager">
    ${prev ? `<a href="${root}${ax.dir}/${prev.id}.html"><i>上一组</i><b>${esc(prev.name)}</b></a>` : "<span></span>"}
    ${next ? `<a class="nx" href="${root}${ax.dir}/${next.id}.html"><i>下一组</i><b>${esc(next.name)}</b></a>` : "<span></span>"}
  </nav>
</main>
` + footer(root) + SCRIPTS(root) + `</body>
</html>
`;
}

/* ---------- 视角总览页 ---------- */
function axisPage(axisId) {
  const ax = AX[axisId];
  const root = "./";
  const total = ax.src.reduce((n, c) => n + groupEntries(axisId, c).length, 0);
  const cards = ax.src.map(c => {
    const list = groupEntries(axisId, c);
    const peek = list.slice(0, 3).map(e => e.title).join(" · ");
    return `<a class="gcard" href="./${ax.dir}/${c.id}.html">
    <span class="cat-seal">${esc(c.seal)}</span>
    <h2>${esc(c.name)}<span class="n">${list.length}</span></h2>
    <p>${esc(c.desc)}</p>
    <p class="peek">${esc(peek)}${list.length > 3 ? " …" : ""}</p>
  </a>`;
  }).join("\n");

  return head({
    title: `${ax.label} · ${ax.name} · 悟言`,
    desc: `${ax.lede} 共 ${ax.src.length} ${ax.one.replace("类", "类").replace("个", "个")}、${ENTRIES.length} 则准则。`,
    path: ax.file, root
  }) + header(root, axisId) + `
<main class="page" id="main">
  <nav class="crumb" aria-label="位置">
    <a href="./index.html">悟言</a><span>/</span><a href="./all.html">全部准则</a><span>/</span><em>${ax.label}</em>
  </nav>

  <header class="axis-hero page-hero">
    <p class="eyebrow">${ax.label}</p>
    <h1>${ax.name}</h1>
    <p class="lede">${esc(ax.lede)}</p>
    <p class="cat-meta">${ax.src.length} ${ax.one} · 合计 ${total} 条${axisId === "cat" ? "" : "（含重复计数）"}</p>
  </header>

  <div class="grid">
${cards}
  </div>

  <nav class="axis-switch" aria-label="换个角度">
    <span>换个角度</span>
    ${AXES.map(a => `<a class="${a.id === axisId ? "on" : ""}" href="./${a.file}">${a.label}</a>`).join("")}
  </nav>
</main>
` + footer(root) + SCRIPTS(root) + `</body>
</html>
`;
}

/* ---------- 首页 ---------- */
function indexPage() {
  const root = "./";
  const cards = AXES.map(a => `<a class="gcard axis-card" href="./${a.file}">
    <p class="eyebrow">${a.label}</p>
    <h2>${a.name}<span class="n">${a.src.length}</span></h2>
    <p>${esc(a.lede.split("。")[0])}。</p>
    <p class="peek">${esc(a.src.slice(0, 4).map(c => c.name).join(" · "))} …</p>
  </a>`).join("\n");

  const picks = ["先听后说", "同桌的界线先说清", "被孤立时，先找一个人说话"]
    .map(t => ENTRIES.find(e => e.title === t)).filter(Boolean);

  return head({
    title: `悟言 · 为人处世 ${ENTRIES.length} 则`,
    desc: `悟言收 ${ENTRIES.length} 条为人处世的常用准则，可按性质（${CATS.length} 类）、按场景（${SCENES.length} 类）、按人生阶段（${STAGES.length} 段）三种方式翻，每条配一则虚构故事和 2～3 条可执行动作。`,
    path: "index.html", root
  }) + header(root, "") + `
<main class="page home" id="main">
  <section class="hero">
    <h1 class="sr-only">悟言 · 为人处世 ${ENTRIES.length} 则与故事</h1>
    <p class="hero-quote">「世事洞明皆学问，人情练达即文章。」<cite>—— 《红楼梦》</cite></p>
    <div class="hero-line"></div>
    <p class="hero-intro">悟言收 ${ENTRIES.length} 条为人处世的常用准则。三条路进：按性质看这是什么道理，按场景看在哪里用得上，按阶段看哪一段最该先学会。每一条只讲一件事——为什么这样做，以及一个故事里这样做与不这样做的差别。</p>
    <div class="hero-meta">
      <div class="stat"><b>${CATS.length}</b><span>类性质</span></div>
      <div class="stat"><b>${SCENES.length}</b><span>类场景</span></div>
      <div class="stat"><b>${STAGES.length}</b><span>个人生阶段</span></div>
      <div class="stat"><b>${ENTRIES.length}</b><span>则与故事</span></div>
    </div>
    <div class="hero-btns">
      <a class="btn solid" href="./all.html">全部 ${ENTRIES.length} 则</a>
      <a class="btn" href="./cat/speech.html">从「好好说话」读起</a>
    </div>
  </section>

  <section class="home-sec">
    <h2 class="sec-title">三个入口</h2>
    <div class="grid axis-grid">
${cards}
    </div>
  </section>

  <section class="home-sec">
    <h2 class="sec-title">不知道从哪读起</h2>
    <p class="sec-note">这三则是被读得最多的起点：先听、先划界、先把一个人的关系接住。</p>
    <div class="entries">
      ${picks.map((e, i) => entryHTML(e, i, "home", root)).join("\n")}
    </div>
  </section>
</main>
` + footer(root) + SCRIPTS(root) + `</body>
</html>
`;
}

/* ---------- 全部准则（一页，按性质分组，带搜索） ---------- */
function allPage() {
  const root = "./";
  const sections = CATS.map(c => {
    const list = groupEntries("cat", c);
    return `<section class="cat" id="g-${c.id}">
  <div class="cat-head"><span class="cat-seal">${esc(c.seal)}</span><h2>${esc(c.name)}</h2><a class="cat-link" href="./cat/${c.id}.html">这一类 ${list.length} 则 ›</a></div>
  <p class="cat-desc">${esc(c.desc)}</p>
  <div class="entries">
    ${list.map((e, i) => entryHTML(e, i, "cat", root)).join("\n")}
  </div>
</section>`;
  }).join("\n");

  const rail = `<p class="rail-title">七类性质</p>` + CATS.map(c =>
    `<a href="#g-${c.id}" data-group="${c.id}">${esc(c.name)}<span class="n">${groupEntries("cat", c).length}</span></a>`
  ).join("");

  const title = `全部准则 · ${ENTRIES.length} 则 · 悟言`;
  const desc = `悟言全部 ${ENTRIES.length} 则的清单，按性质分七类，可搜索标题、要义、故事与做法。`;

  return head({ title, desc, path: "all.html", root, bodyAttrs: ' data-search="inline"' }) + header(root, "home") + `
<main class="page" id="main">
  <header class="axis-hero tight page-hero">
    <p class="eyebrow">全部准则</p>
    <h1>${ENTRIES.length} 则，按性质排开</h1>
    <p class="lede">按性质分成七类，每类下面按顺序排。想按场景或阶段看，从${AXES.slice(1).map(a => `<a class="inline-link" href="./${a.file}">${a.label}</a>`).join("、")}进。</p>
    <p class="lede print-hint"><button class="tool print-btn" type="button" onclick="window.print()">打印这本清单</button> 打印时会去掉导航与按钮，只留标题、要义与标签；想装订成小书，用<a class="inline-link" href="./book.html">小册子版</a>。</p>
  </header>

  <div class="wrap">
    <nav class="rail" id="rail" aria-label="分类导航">${rail}</nav>
    <div class="content" id="content">
      ${sections}
      <div class="empty" id="empty">没有找到相关的准则，换个词试试。</div>
    </div>
  </div>
</main>
` + footer(root) + SCRIPTS(root) + `
<script>
/* 全部准则：搜索过滤 + 侧栏计数联动 */
(function(){
  var q = document.getElementById("q");
  var rail = document.getElementById("rail");
  var content = document.getElementById("content");
  var empty = document.getElementById("empty");
  var hay = WY.hay;

  var kw0 = new URLSearchParams(location.search).get("q");
  if(kw0) q.value = kw0;

  function paint(kw){
    var k = (kw || "").trim();
    var total = 0;
    document.querySelectorAll(".cat").forEach(function(sec){
      var n = 0;
      sec.querySelectorAll(".entry").forEach(function(a){
        var keep = !k || a.textContent.indexOf(k) > -1;
        a.style.display = keep ? "" : "none";
        if(keep) n++;
      });
      total += n;
      sec.style.display = n ? "" : "none";
      var id = sec.id.replace("g-","");
      var link = rail.querySelector('a[data-group="' + id + '"]');
      if(link){ link.classList.toggle("dim", !n); var s = link.querySelector(".n"); if(s) s.textContent = n; }
    });
    empty.style.display = total ? "none" : "block";
  }

  var timer = null;
  q.addEventListener("input", function(){
    clearTimeout(timer);
    timer = setTimeout(function(){ paint(q.value); }, 150);
  });
  paint(q.value);

  var io = new IntersectionObserver(function(rows){
    rows.forEach(function(r){
      if(!r.isIntersecting) return;
      var id = r.target.id.replace("g-","");
      rail.querySelectorAll("a").forEach(function(a){ a.classList.toggle("on", a.dataset.group === id); });
    });
  }, {rootMargin:"-96px 0px -68% 0px", threshold:0});
  document.querySelectorAll(".cat").forEach(function(s){ io.observe(s); });
})();
</script>
</body>
</html>
`;
}

/* ---------- 共用：一行准则（带本机操作按钮） ---------- */
function stRow(e, root, act){
  return `<div class="st-item" data-no="${e.no}">
  <a class="st-main" href="${root}detail/${e.no}.html">
    <span class="idx">${e.pad}</span>
    <span class="body"><h3>${esc(e.title)}</h3><p class="gist">${esc(e.gist)}</p>
    <span class="tgs">${tagsHTML(e, "none")}</span></span>
  </a>
  <span class="st-act">${act}</span>
</div>`;
}
const PLAN_BTN = no => `<button class="st-btn" type="button" data-plan="${no}">加入计划</button>`;

/* ---------- 在读页（本机记录） ---------- */
function readingPage() {
  const root = "./";
  const picks = [1, 7, 17].map(n => ENTRIES[n - 1]).filter(Boolean);
  return head({
    title: "在读 · 悟言",
    desc: "悟言「在读」：记录你在这台设备上标记为在读的准则，存在本机浏览器，换设备即回到空白。",
    path: "reading.html", root
  }) + header(root, "reading") + `
<main class="page" id="main">
  <nav class="crumb" aria-label="位置"><a href="./index.html">悟言</a><span>/</span><em>在读</em></nav>
  <header class="axis-hero tight page-hero">
    <p class="eyebrow">在读</p>
    <h1>正在读的这几则</h1>
    <p class="lede">这里只放你在这台设备的浏览器里点过「在读」的准则，最近标记的排在最前。读完点一下「读完」就移出。记录只存本机，换浏览器或清缓存，就回到空白的默认状态。</p>
  </header>

  <div class="st-list" id="stList"></div>
  <p class="st-empty" id="stEmpty" hidden>还没有在读的。去<a class="inline-link" href="./all.html">全部准则</a>里挑一则，或在任意一则的详情页点「在读」。</p>

  <section class="home-sec">
    <h2 class="sec-title">还没挑的话，先从这三则起</h2>
    <p class="sec-note">先听、先记住小事、先把关系的刻度摸清——这三则是多数人补得回来的三个起点。</p>
    <div class="entries">
      ${picks.map((e, i) => entryHTML(e, i, "home", root)).join("\n")}
    </div>
  </section>
</main>
` + footer(root) + SCRIPTS(root) + `
<script>
(function(){
  var list = document.getElementById("stList");
  var empty = document.getElementById("stEmpty");
  function row(e){
    return '<div class="st-item" data-no="' + e.no + '">'
      + '<a class="st-main" href="./detail/' + e.no + '.html"><span class="idx">' + e.pad + '</span>'
      + '<span class="body"><h3>' + e.title + '</h3><p class="gist">' + e.gist + '</p></span></a>'
      + '<span class="st-act"><button class="st-btn" type="button" data-done="' + e.no + '">读完</button></span>'
      + '</div>';
  }
  function paint(){
    var nos = WY.local.list("reading");
    list.innerHTML = nos.map(function(no){ var e = WY.byNo(no); return e ? row(e) : ""; }).join("");
    empty.hidden = nos.length > 0;
  }
  list.addEventListener("click", function(ev){
    var b = ev.target.closest("[data-done]");
    if(!b) return;
    WY.local.remove("reading", b.getAttribute("data-done"));
    paint();
  });
  paint();
})();
</script>
</body>
</html>
`;
}

/* ---------- 推荐页（编排好的读法 + 我的计划） ---------- */
const RECS = [
  { name: "起步 · 听和说", note: "先学会听、会说「不」、把话留三分。", nos: [1, 2, 3] },
  { name: "职场 · 先把事做稳", note: "职场里八成的问题不在能力，在这五件小事。", nos: [37, 14, 18, 29, 39] },
  { name: "关系 · 亲疏有度", note: "有来有往、有刻度、有边界，关系才长久。", nos: [33, 17, 35, 15] },
  { name: "情绪 · 收住那一下", note: "被误解、得意、深夜，是三个最容易失控的时刻。", nos: [23, 24, 26] },
  { name: "家里与长辈", note: "越亲近越容易把话说成通知，这三则专治这个。", nos: [6, 13, 36] }
];
function recommendPage() {
  const root = "./";
  const secs = RECS.map(g => `<section class="home-sec">
    <h2 class="sec-title">${esc(g.name)}</h2>
    <p class="sec-note">${esc(g.note)}</p>
    <div class="st-list">
${g.nos.map(n => ENTRIES[n - 1]).filter(Boolean).map(e => stRow(e, root, PLAN_BTN(e.no))).join("\n")}
    </div>
  </section>`).join("\n");

  return head({
    title: "推荐 · 悟言",
    desc: "悟言推荐：一份编排好的读法，按起步、职场、关系、情绪、家里五组排开，可加入本机计划逐条读。",
    path: "recommend.html", root
  }) + header(root, "plan") + `
<main class="page" id="main">
  <nav class="crumb" aria-label="位置"><a href="./index.html">悟言</a><span>/</span><em>推荐</em></nav>
  <header class="axis-hero tight page-hero">
    <p class="eyebrow">推荐</p>
    <h1>一条线读下去</h1>
    <p class="lede">${ENTRIES.length} 则一次读不完，也不必按顺序读。下面这份是编好的读法：${RECS.length} 组、${RECS.reduce((a, g) => a + g.nos.length, 0)} 则，从听到说到职场再到家里。想跟就点「加入计划」，攒成自己的清单；点「开始读」进详情，同时记成在读。</p>
  </header>
${secs}
  <section class="home-sec">
    <h2 class="sec-title">我的计划 <span class="n" id="planN">0</span></h2>
    <p class="sec-note">这份清单只存在本机浏览器里，换设备或清缓存就空了，回到上面这份默认推荐。</p>
    <div class="st-list" id="planList"></div>
    <p class="st-empty" id="planEmpty" hidden>还没有加入的。上面任意一则点「加入计划」，就会攒到这里。</p>
  </section>
</main>
` + footer(root) + SCRIPTS(root) + `
<script>
(function(){
  var planList = document.getElementById("planList");
  var planEmpty = document.getElementById("planEmpty");
  var planN = document.getElementById("planN");

  function row(e){
    return '<div class="st-item" data-no="' + e.no + '">'
      + '<a class="st-main" href="./detail/' + e.no + '.html"><span class="idx">' + e.pad + '</span>'
      + '<span class="body"><h3>' + e.title + '</h3><p class="gist">' + e.gist + '</p></span></a>'
      + '<span class="st-act"><button class="st-btn solid" type="button" data-start="' + e.no + '">开始读</button>'
      + '<button class="st-btn" type="button" data-drop="' + e.no + '">移除</button></span>'
      + '</div>';
  }
  function paint(){
    var nos = WY.local.list("plan");
    planList.innerHTML = nos.map(function(no){ var e = WY.byNo(no); return e ? row(e) : ""; }).join("");
    planEmpty.hidden = nos.length > 0;
    planN.textContent = nos.length;
    document.querySelectorAll("[data-plan]").forEach(function(b){
      var on = WY.local.has("plan", b.getAttribute("data-plan"));
      b.classList.toggle("on", on);
      b.textContent = on ? "已在计划" : "加入计划";
    });
  }
  document.addEventListener("click", function(ev){
    var t = ev.target.closest("[data-plan],[data-start],[data-drop]");
    if(!t) return;
    if(t.hasAttribute("data-plan")){
      WY.local.toggle("plan", t.getAttribute("data-plan"));
      paint();
    } else if(t.hasAttribute("data-drop")){
      WY.local.remove("plan", t.getAttribute("data-drop"));
      paint();
    } else {
      var no = t.getAttribute("data-start");
      WY.local.add("reading", no);
      location.href = "./detail/" + no + ".html";
    }
  });
  paint();
})();
</script>
</body>
</html>
`;
}

const FAB = `<p class="sr-only" id="ttsLive" aria-live="polite" role="status"></p>

<!-- 浮动朗读按钮：点圆钮就开读，⋯ 展开语速/连播/停止 -->
<div class="fab" id="fab" hidden>
  <div class="fab-panel" id="fabPanel" hidden>
    <button class="fp" id="fStop">停止</button>
    <button class="fp" id="fRate">1.0×</button>
    <button class="fp" id="fAuto" aria-pressed="true">连播</button>
    <span class="fp-stat" id="fStat">共 8 段</span>
  </div>
  <div class="fab-row">
    <button class="fab-more" id="fabMore" aria-label="朗读设置" aria-expanded="false" title="朗读设置">⋯</button>
    <button class="fab-play" id="fabPlay" aria-label="朗读这一则" aria-pressed="false" title="朗读这一则（空格键也可以）">
      <svg class="fab-ring" viewBox="0 0 56 56" aria-hidden="true">
        <circle class="fab-ring-bg" cx="28" cy="28" r="26"></circle>
        <circle class="fab-ring-fg" id="fabRing" cx="28" cy="28" r="26"></circle>
      </svg>
      <svg class="fab-icon i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.4v13.2L19 12z"></path></svg>
      <svg class="fab-icon i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="5.6" width="3.1" height="12.8" rx="1.2"></rect><rect x="13.4" y="5.6" width="3.1" height="12.8" rx="1.2"></rect></svg>
    </button>
  </div>
</div>`;

/* ---------- 详情页（静态化：每则一个 detail/<no>.html） ---------- */
function detailBody(e, root) {
  const prev = ENTRIES[e.no - 2], next = ENTRIES[e.no];
  const sceneLinks = e.scenes.map(id =>
    `<a class="k-link" href="${root}scene/${id}.html">${esc(SCENE_NAME[id] || id)}</a>`).join('<span class="k-sep">·</span>');
  const stageLinks = e.stages.map(id =>
    `<a class="k-link" href="${root}stage/${id}.html">${esc(STAGE_NAME[id] || id)}</a>`).join('<span class="k-sep">·</span>');
  const todo = e.todo.map(t => `<li>${esc(t)}</li>`).join("");
  return `<p class="detail-kicker"><a class="k-link" href="${root}cat/${e.cat}.html"><b>${esc(e.catName)}</b></a> ／ ${sceneLinks} ／ 第 ${e.no} 则</p>
<p class="detail-where">常用于 ${stageLinks}</p>
<h1 class="detail-title">${esc(e.title)}</h1>
<div class="act-row">
<button class="act-btn" type="button" data-act="reading" aria-pressed="false">标记在读</button>
<button class="act-btn" type="button" data-act="plan" aria-pressed="false">加入计划</button>
</div>
<p class="detail-gist">${esc(e.gist)}</p>
<div class="blk"><h4>为什么</h4><p>${esc(e.explain)}</p></div>
<div class="story"><p>${esc(e.story)}</p></div>
<div class="blk todo"><h4>怎么做</h4><ol>${todo}</ol></div>
<div class="lesson"><span>启示</span><p>${esc(e.lesson)}</p></div>
<div class="detail-tools">
<button class="tool" id="copyLink">复制这一则的链接</button>
<button class="tool" id="again">再读一则</button>
<button class="tool print-btn" type="button" onclick="window.print()">打印这一则</button>
</div>
<p class="print-source">悟言 · 为人处世 ${ENTRIES.length} 则与故事 · ${HOST}/detail/${e.no}.html</p>
<nav class="detail-nav">
${prev ? `<a href="./${prev.no}.html"><i>上一则</i><b>${esc(prev.title)}</b></a>` : "<span></span>"}
${next ? `<a class="nx" href="./${next.no}.html"><i>下一则</i><b>${esc(next.title)}</b></a>` : "<span></span>"}
</nav>`;
}

function detailPage(e) {
  const root = "../";
  return head({
    title: `${e.title} · 悟言`,
    desc: e.gist,
    path: `detail/${e.no}.html`,
    root
  }) + `<body data-base="${root}">
<a class="skip" href="#article">跳到正文</a>
${header(root, "")}
<main class="detail-wrap" id="article">${detailBody(e, root)}</main>
${FAB}
<script>window.WY_PAGE = { no: ${e.no} };</script>
${SCRIPTS(root)}<script src="${root}assets/detail.js"></script>
</body>
</html>
`;
}

/* ---------- 小册子（book.html）：封面 + 目录 + 按性质连排，打印即成册 ---------- */
function bookPage() {
  const root = "./";
  const today = new Date().toISOString().slice(0, 10);
  const toc = CATS.map(c => {
    const list = ENTRIES.filter(e => e.cat === c.id);
    return `<li><b>${esc(c.name)}</b><span>${list.length} 则</span>
      <em>${list.map(e => `<a href="#n${e.no}">${esc(e.title)}</a>`).join("、")}</em></li>`;
  }).join("\n");
  const body = CATS.map(c => {
    const list = ENTRIES.filter(e => e.cat === c.id);
    return `<section class="bk-part">
  <h2 class="bk-cat"><i>${esc(c.seal)}</i>${esc(c.name)}<span>${list.length} 则</span></h2>
  <p class="bk-cat-desc">${esc(c.desc)}</p>
${list.map(e => `<article class="bk-entry" id="n${e.no}">
  <h3><span class="bk-no">${e.pad}</span>${esc(e.title)}</h3>
  <p class="bk-gist">${esc(e.gist)}</p>
  <p class="bk-why">${esc(e.explain)}</p>
  <div class="bk-story">${esc(e.story)}</div>
  <ol class="bk-todo">${e.todo.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
  <p class="bk-lesson"><b>启示</b>${esc(e.lesson)}</p>
</article>`).join("\n")}
</section>`;
  }).join("\n");

  return head({
    title: `小册子 · ${ENTRIES.length} 则 · 悟言`,
    desc: `悟言 ${ENTRIES.length} 则为人处世准则的小册子版：封面、目录、按性质连排，A4 打印即可装订。`,
    path: "book.html",
    root
  }) + header(root, "") + `
<main class="page book" id="main">
  <section class="bk-cover">
    <div class="bk-seal">悟</div>
    <h1>悟言</h1>
    <p class="bk-sub">为人处世 · ${ENTRIES.length} 则与故事</p>
    <p class="bk-quote">世事洞明皆学问，<br>人情练达即文章。</p>
    <p class="bk-cite">——《红楼梦》</p>
    <p class="bk-meta">七类性质 · 七类场景 · 五个人生阶段<br>${today} · ${HOST}</p>
    <p class="bk-hint print-hint">屏幕上只是一份可读的底稿；点「打印成册」或用浏览器打印（A4、默认边距）即得可直接装订的小册子。</p>
    <p class="print-hint"><button class="tool print-btn" type="button" onclick="window.print()">打印成册</button></p>
  </section>

  <section class="bk-toc">
    <h2>目录</h2>
    <ol>${toc}</ol>
  </section>

  ${body}

  <p class="print-source">悟言 · 为人处世 ${ENTRIES.length} 则与故事 · 故事皆为原创虚构 · ${HOST}</p>
</main>
` + footer(root) + SCRIPTS(root);
}

/* ---------- sitemap ---------- */
function sitemap() {
  const urls = ["index.html", "all.html", "book.html", "about.html", "reading.html", "recommend.html", ...AXES.map(a => a.file)];
  CATS.forEach(c => urls.push(`cat/${c.id}.html`));
  SCENES.forEach(s => urls.push(`scene/${s.id}.html`));
  STAGES.forEach(s => urls.push(`stage/${s.id}.html`));
  ENTRIES.forEach(e => urls.push(`detail/${e.no}.html`));
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}/${u.replace(/&/g, "&amp;")}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`;
}

/* ---------- 把手写页（详情 / 关于 / 404）的头部导航刷成同一套 ---------- */
function patchHandNav(){
  const map = { "detail.html": "", "about.html": "about", "404.html": null };
  Object.keys(map).forEach(f => {
    const file = path.join(ROOT, f);
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, "utf8");
    const active = map[f];
    if (active === null) return;   // 404 是独立兜底页，不挂站点头部
    let next = html.replace(/<header class="top">[\s\S]*?<\/header>/, () => header("./", active));
    if (next !== html) { fs.writeFileSync(file, next); console.log("header synced:", f); }
  });
}

/* ---------- 落盘 ---------- */
function write(rel, html) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
  console.log("wrote", rel);
}

write("index.html", indexPage());
write("all.html", allPage());
AXES.forEach(a => {
  write(a.file, axisPage(a.id));
  a.src.forEach((g, i) => write(`${a.dir}/${g.id}.html`, catPage(a.id, g, i)));
});
write("reading.html", readingPage());
write("recommend.html", recommendPage());
write("book.html", bookPage());
ENTRIES.forEach(e => write(`detail/${e.no}.html`, detailPage(e)));
write("sitemap.xml", sitemap());
patchHandNav();

const count = 5 + AXES.length + CATS.length + SCENES.length + STAGES.length + ENTRIES.length;
console.log(`\n共生成 ${count} 个页面（不含手写的 about.html / 404.html，头部已同步）+ sitemap.xml（${count + 1} 条 URL，含 about）；详情页为 detail/<no>.html，detail.html 保留为带参入口`);
