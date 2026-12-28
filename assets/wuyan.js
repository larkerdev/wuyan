/* 悟言 · 共享层：数据整理 + 主题切换 + 头部搜索（三页共用） */
(function () {
  var D = window.WUYAN_DATA || {};
  var CATS = D.CATS || [];
  var ENTRIES = D.ENTRIES || [];
  var SCENES = D.SCENES || [];
  var SCENE_OF = D.SCENE_OF || {};
  var STAGES = D.STAGES || [];
  var STAGE_OF = D.STAGE_OF || {};
  var TODO_OF = D.TODO_OF || {};

  var SCENE_NAME = {};
  SCENES.forEach(function (s) { SCENE_NAME[s.id] = s.name; });
  var STAGE_NAME = {};
  STAGES.forEach(function (s) { STAGE_NAME[s.id] = s.name; });

  /* 补齐编号、分类名、场景与做法（都以标题为键，改标题要同步改 data.js 里的 SCENE_OF / TODO_OF） */
  ENTRIES.forEach(function (e, i) {
    e.no = i + 1;
    e.pad = String(i + 1).padStart(2, "0");
    e.catName = (CATS.filter(function (c) { return c.id === e.cat; })[0] || {}).name || "";
    e.scenes = (SCENE_OF[e.title] || []).slice();
    e.todo = TODO_OF[e.title] || [];
    e.stages = (STAGE_OF[e.title] || []).slice();
  });

  function sceneNames(e) {
    return e.scenes.map(function (id) { return SCENE_NAME[id] || ""; }).filter(Boolean);
  }

  function stageNames(e) {
    return e.stages.map(function (id) { return STAGE_NAME[id] || ""; }).filter(Boolean);
  }

  function hay(e) {
    return e.title + e.gist + e.explain + e.story + e.lesson + e.catName
      + sceneNames(e).join("") + e.scenes.join("")
      + stageNames(e).join("") + e.stages.join("");
  }

  function byNo(no) {
    var n = Number(no);
    return ENTRIES.filter(function (x) { return x.no === n; })[0] || null;
  }

  /* ================= 主题 ================= */
  var THEMES = ["paper", "celadon", "amber", "night"];

  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    document.querySelectorAll(".dot").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.themeBtn === t));
    });
    try { localStorage.setItem("wuyan-theme", t); } catch (e) {}
  }

  document.querySelectorAll(".dot").forEach(function (b) {
    b.addEventListener("click", function () { setTheme(b.dataset.themeBtn); });
  });

  (function initTheme() {
    var t = null;
    try { t = localStorage.getItem("wuyan-theme"); } catch (e) {}
    if (!t || THEMES.indexOf(t) < 0) {
      t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "paper";
    }
    setTheme(t);
  })();

  /* ================= 头部搜索（三页共用） ================= */
  (function initHeaderSearch(){
    var box = document.getElementById("searchBox");
    var tog = document.getElementById("searchToggle");
    var q = document.getElementById("q");
    if(!box || !q) return;
    if(tog){
      tog.addEventListener("click", function(){
        var on = box.classList.toggle("mobile-on");
        tog.setAttribute("aria-expanded", String(on));
        if(on) q.focus();
      });
    }
    document.addEventListener("click", function(ev){
      if(!box.classList.contains("mobile-on")) return;
      if(box.contains(ev.target) || (tog && tog.contains(ev.target))) return;
      box.classList.remove("mobile-on");
      if(tog) tog.setAttribute("aria-expanded","false");
    });
    /* 详情页、凡例页、分类页：回车带着关键词回「全部准则」搜 */
    q.addEventListener("keydown", function(ev){
      if(ev.key !== "Enter") return;
      /* 首页与「全部准则」自己处理搜索（后者在本页过滤），只有别的页才跳过去 */
      if(document.body.dataset.search === "inline") return;
      var kw = q.value.trim();
      var root = document.body.dataset.root || "./";
      location.href = root + "all.html" + (kw ? "?q=" + encodeURIComponent(kw) : "");
    });
  })();


  /* ================= 头部子菜单（性质 / 场景 / 年龄段） ================= */
  (function initNavDrop(){
    var drops = Array.prototype.slice.call(document.querySelectorAll("[data-drop]"));
    if(!drops.length) return;
    function close(except){
      drops.forEach(function(d){
        if(d === except) return;
        d.classList.remove("open");
        var b = d.querySelector(".navdrop-btn");
        if(b) b.setAttribute("aria-expanded","false");
      });
    }
    drops.forEach(function(d){
      var b = d.querySelector(".navdrop-btn");
      if(!b) return;
      b.addEventListener("click", function(ev){
        ev.preventDefault();
        var on = !d.classList.contains("open");
        close(d);
        d.classList.toggle("open", on);
        b.setAttribute("aria-expanded", String(on));
      });
      /* 键盘：打开后 Esc 收起，回到按钮 */
      d.addEventListener("keydown", function(ev){
        if(ev.key === "Escape" && d.classList.contains("open")){
          d.classList.remove("open");
          b.setAttribute("aria-expanded","false");
          b.focus();
        }
      });
    });
    document.addEventListener("click", function(ev){
      drops.forEach(function(d){
        if(d.contains(ev.target)) return;
        d.classList.remove("open");
        var b = d.querySelector(".navdrop-btn");
        if(b) b.setAttribute("aria-expanded","false");
      });
    });
  })();

  window.WY = {
    CATS: CATS, ENTRIES: ENTRIES, SCENES: SCENES, SCENE_NAME: SCENE_NAME,
    STAGES: STAGES, STAGE_NAME: STAGE_NAME,
    sceneNames: sceneNames, stageNames: stageNames, hay: hay, byNo: byNo, setTheme: setTheme
  };
})();
