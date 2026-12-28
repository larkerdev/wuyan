/* 悟言 · 静态页面生成器
   从 data.js 生成：首页、全部准则、三个视角总览页、每类一页（性质 7 / 场景 7 / 阶段 5）、sitemap。
   用法：node tools/make-pages.js
   注意：详情页 detail.html 不生成，仍由页面读 data.js 渲染。 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://larkerdev.github.io/wuyan";

/* ---------- 读数据 ---------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, "data.js"), "utf8"), sandbox);
const D = sandbox.window.WUYAN_DATA;
const CATS = D.CATS, ENTRIES = D.ENTRIES, SCENES = D.SCENES, STAGES = D.STAGES;
const SCENE_OF = D.SCENE_OF, STAGE_OF = D.STAGE_OF;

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
<link rel="canonical" href="${SITE}/${o.path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="悟言">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE}/${o.path}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='8' fill='%23a63d2f'/%3E%3Ctext x='20' y='28' text-anchor='middle' font-size='22' font-family='serif' fill='%23fff8ec'%3E悟%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="https://miaoda.feishu.cn/fonts/css2?family=Noto+Serif+SC:wght@400;500;600;700&family=Noto+Sans+SC:wght@300;400;500&display=swap">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body data-root="${root}"${o.bodyAttrs || ""}>
`;
}

/* ---------- 头部主题选择：一颗当前色 + 展开面板 ---------- */
function themePicker(){
  const items = [
    ["paper", "p", "素纸"], ["celadon", "c", "青瓷"], ["amber", "a", "暖棕"], ["night", "n", "夜读"]
  ].map(([id, cls, name], i) =>
    `        <button class="tp" type="button" data-theme-btn="${id}" aria-pressed="${i === 0 ? "true" : "false"}"><i class="tp-swatch ${cls}" aria-hidden="true"></i>${name}</button>`
  ).join("\n");
  return `<div class="themepick" data-theme-pick>
      <button class="themepick-btn" type="button" aria-expanded="false" aria-controls="themeMenu" aria-label="切换主题风格" title="切换主题风格">
        <span class="tp-swatch p" data-tp-current aria-hidden="true"></span>
      </button>
      <div class="themepick-menu" id="themeMenu" role="menu" aria-label="主题风格">
${items}
      </div>
    </div>`;
}

/* ---------- 头部三组子菜单（性质 / 场景 / 阶段） ---------- */
function navMenus(root, active){
  const conf = [
    { id: "cat",   label: "性质",   short: "性质", file: "cats.html",   dir: "cat",   src: CATS },
    { id: "scene", label: "场景",   short: "场景", file: "scenes.html", dir: "scene", src: SCENES },
    { id: "stage", label: "年龄段", short: "年龄", file: "stages.html", dir: "stage", src: STAGES }
  ];
  const member = (id, c) => id === "cat" ? c.id : (id === "scene"
      ? (c.id) : c.id);
  return conf.map(g => {
    const on = active === g.id ? " on" : "";
    const items = g.src.map(c => {
      const n = ENTRIES.filter(e => g.id === "cat" ? e.cat === c.id
        : g.id === "scene" ? e.scenes.includes(c.id) : e.stages.includes(c.id)).length;
      return `<a role="menuitem" href="${root}${g.dir}/${c.id}.html">${esc(c.name)}<span class="n">${n}</span></a>`;
    }).join("");
    return `    <div class="navdrop" data-drop>
      <button class="navdrop-btn${on}" type="button" aria-expanded="false" aria-controls="drop-${g.id}">
        <span class="lg">${g.label}</span><span class="sm">${g.short}</span><i class="caret" aria-hidden="true"></i>
      </button>
      <div class="navdrop-menu" id="drop-${g.id}" role="menu">
        <a class="dm-all" role="menuitem" href="${root}${g.file}">${g.id === "cat" ? "七类性质" : g.id === "scene" ? "七类场景" : "五个人生阶段"} 总览</a>
        ${items}
      </div>
    </div>`;
  }).join("\n");
}

function header(root, active) {
  const onHome = (active === "" || active === "home") ? ' class="on" aria-current="page"' : "";
  const onAll = active === "all" ? ' class="on" aria-current="page"' : "";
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
    <a href="${root}about.html"${onAbout}><span class="lg">凡例</span><span class="sm">凡例</span></a>
  </nav>
  <div class="top-right">
    <button class="search-toggle" id="searchToggle" aria-label="搜索准则" aria-expanded="false" aria-controls="searchBox">
      <svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.4"/><path d="M11 11l3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </button>
    <label class="search" id="searchBox">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.4"/><path d="M11 11l3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      <input id="q" type="search" placeholder="搜准则或故事" autocomplete="off" aria-label="搜索准则">
    </label>
    ${themePicker()}
  </div>
</header>
`;
}

function footer(root) {
  return `<footer class="foot">
  <div class="fseal"><i>悟</i>悟言</div>
  <div class="foot-note">故事皆为原创虚构，供自省参考 · <a href="${root}about.html" class="foot-link">凡例</a> · <a href="${root}all.html" class="foot-link">全部 ${ENTRIES.length} 则</a></div>
</footer>
`;
}

const SCRIPTS = (root) => `<script src="${root}data.js"></script>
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
  return `<a class="entry" href="${root}detail.html?no=${e.no}">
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
<main class="page">
  <nav class="crumb" aria-label="位置">
    <a href="${root}index.html">悟言</a><span>/</span><a href="${root}${ax.file}">${ax.label}</a><span>/</span><em>${esc(g.name)}</em>
  </nav>

  <header class="cat-hero">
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
<main class="page">
  <nav class="crumb" aria-label="位置">
    <a href="./index.html">悟言</a><span>/</span><a href="./all.html">全部准则</a><span>/</span><em>${ax.label}</em>
  </nav>

  <header class="axis-hero">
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
<main class="page home">
  <section class="hero">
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
<main class="page">
  <header class="axis-hero tight">
    <p class="eyebrow">全部准则</p>
    <h1>${ENTRIES.length} 则，按性质排开</h1>
    <p class="lede">按性质分成七类，每类下面按顺序排。想按场景或阶段看，从${AXES.slice(1).map(a => `<a class="inline-link" href="./${a.file}">${a.label}</a>`).join("、")}进。</p>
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

/* ---------- sitemap ---------- */
function sitemap() {
  const urls = ["index.html", "all.html", "about.html", ...AXES.map(a => a.file)];
  CATS.forEach(c => urls.push(`cat/${c.id}.html`));
  SCENES.forEach(s => urls.push(`scene/${s.id}.html`));
  STAGES.forEach(s => urls.push(`stage/${s.id}.html`));
  ENTRIES.forEach(e => urls.push(`detail.html?no=${e.no}`));
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}/${u.replace(/&/g, "&amp;")}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`;
}

/* ---------- 把手写页（详情 / 凡例 / 404）的头部导航刷成同一套 ---------- */
function patchHandNav(){
  const map = { "detail.html": "all", "about.html": "about", "404.html": "" };
  Object.keys(map).forEach(f => {
    const file = path.join(ROOT, f);
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, "utf8");
    const active = map[f];
    const onHome = (active === "" || active === "home") ? ' class="on" aria-current="page"' : "";
    const onAll = active === "all" ? ' class="on" aria-current="page"' : "";
    const onAbout = active === "about" ? ' class="on" aria-current="page"' : "";
    const nav = `<nav class="mainnav" aria-label="站点导航">
    <a href="./index.html"${onHome}><span class="lg">首页</span><span class="sm">首页</span></a>
${navMenus("./", active)}
    <a href="./about.html"${onAbout}><span class="lg">凡例</span><span class="sm">凡例</span></a>
  </nav>`;
    let next = html.replace(/<nav class="mainnav"[\s\S]*?<\/nav>/, nav);
    next = next.replace(/<div class="themes"[\s\S]*?<\/div>/, themePicker());
    if (next !== html) { fs.writeFileSync(file, next); console.log("nav patched:", f); }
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
write("sitemap.xml", sitemap());
patchHandNav();

const count = 2 + AXES.length + CATS.length + SCENES.length + STAGES.length;
console.log(`\n共生成 ${count} 个页面 + sitemap.xml（详情页 detail.html 不生成）`);
