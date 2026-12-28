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

  var SWATCH = { paper: "p", celadon: "c", amber: "a", night: "n" };

  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    document.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.themeBtn === t));
    });
    var cur = document.querySelector("[data-tp-current]");
    if (cur) cur.className = "tp-swatch " + (SWATCH[t] || "p");
    try { localStorage.setItem("wuyan-theme", t); } catch (e) {}
  }

  /* 主题收敛成一个入口：点开面板选，选完收起 */
  (function initThemePick(){
    var pick = document.querySelector("[data-theme-pick]");
    if (!pick) return;
    var btn = pick.querySelector(".themepick-btn");
    function open(on){
      pick.classList.toggle("open", on);
      if (btn) btn.setAttribute("aria-expanded", String(on));
    }
    if (btn) btn.addEventListener("click", function(ev){
      ev.preventDefault(); ev.stopPropagation();
      open(!pick.classList.contains("open"));
    });
    pick.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.addEventListener("click", function(){
        setTheme(b.dataset.themeBtn);
        open(false);
        /* 选完立刻收起：短暂屏蔽 hover 展开，否则鼠标还压在上面又会弹回来 */
        pick.classList.add("closing");
        setTimeout(function(){ pick.classList.remove("closing"); }, 700);
        if (btn) btn.focus();
      });
    });
    document.addEventListener("click", function(ev){
      if (!pick.contains(ev.target)) open(false);
    });
    pick.addEventListener("keydown", function(ev){
      if (ev.key === "Escape" && pick.classList.contains("open")) { open(false); if (btn) btn.focus(); }
    });
  })();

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


  /* ================= 头部「分类」：两级导航（左选角度，右列分类） ================= */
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

    /* 分类面板：左栏选角度（性质 / 场景 / 年龄），右侧换成对应分类 */
    drops.forEach(function(d){
      var rail = d.querySelector(".split-rail");
      if(!rail) return;
      var btns = [].slice.call(rail.querySelectorAll(".rail-item"));
      var panes = [].slice.call(d.querySelectorAll(".split-pane"));
      function pick(id){
        btns.forEach(function(x){
          var on = x.getAttribute("data-rail") === id;
          x.classList.toggle("on", on);
          x.setAttribute("aria-selected", String(on));
        });
        panes.forEach(function(p2){ p2.classList.toggle("on", p2.getAttribute("data-pane") === id); });
        d.setAttribute("data-axis", id);
      }
      /* 键盘：上下/左右在角度之间移动 */
      btns.forEach(function(x, k){
        x.addEventListener("keydown", function(ev){
          var n = null;
          if(ev.key === "ArrowDown" || ev.key === "ArrowRight") n = btns[(k + 1) % btns.length];
          else if(ev.key === "ArrowUp" || ev.key === "ArrowLeft") n = btns[(k - 1 + btns.length) % btns.length];
          else if(ev.key === "Home") n = btns[0];
          else if(ev.key === "End") n = btns[btns.length - 1];
          if(!n) return;
          ev.preventDefault();
          pick(n.getAttribute("data-rail"));
          n.focus();
        });
      });
      btns.forEach(function(x){
        var id = x.getAttribute("data-rail");
        x.addEventListener("click", function(){ pick(id); });
        x.addEventListener("mouseenter", function(){ pick(id); });
        x.addEventListener("focus", function(){ pick(id); });
      });
      /* 重新打开时回到当前页所属角度，避免停在别的轴上 */
      var btn = d.querySelector(".navdrop-btn");
      if(btn) btn.addEventListener("click", function(){
        pick(d.getAttribute("data-axis") || (btns[0] && btns[0].getAttribute("data-rail")));
      });
    });
  })();


  /* ---- 本机记录：在读 / 计划（localStorage，只存这台设备的浏览器） ---- */
  var LKEY = "wuyan.v1";
  function lload(){
    var o = {};
    try{ o = JSON.parse(localStorage.getItem(LKEY) || "{}") || {}; }catch(e){ o = {}; }
    return { reading: Array.isArray(o.reading) ? o.reading : [], plan: Array.isArray(o.plan) ? o.plan : [] };
  }
  function lsave(o){ try{ localStorage.setItem(LKEY, JSON.stringify(o)); }catch(e){} }
  var local = {
    load: lload,
    list: function(k){ return lload()[k].map(function(x){ return +x.no; }); },
    has: function(k, no){ return lload()[k].some(function(x){ return +x.no === +no; }); },
    add: function(k, no){
      var o = lload();
      if(o[k].some(function(x){ return +x.no === +no; })) return;
      o[k].unshift({ no: +no, at: Date.now() });
      lsave(o);
      document.dispatchEvent(new CustomEvent("wy:local"));
    },
    remove: function(k, no){
      var o = lload();
      o[k] = o[k].filter(function(x){ return +x.no !== +no; });
      lsave(o);
      document.dispatchEvent(new CustomEvent("wy:local"));
    },
    toggle: function(k, no){ local.has(k, no) ? local.remove(k, no) : local.add(k, no); return local.has(k, no); },
    count: function(k){ return lload()[k].length; }
  };

  /* ---- 列表页给已标记的条目加角标 ---- */
  function markEntries(){
    var r = local.list("reading"), p = local.list("plan");
    document.querySelectorAll('a.entry[href*="detail/"], a.entry[href*="detail.html?no="]').forEach(function(a){
      var m = a.getAttribute("href").match(/detail\/(\d+)\.html|no=(\d+)/);
      if(!m) return;
      var no = +(m[1] || m[2]);
      a.classList.remove("is-read", "is-plan");
      var old = a.querySelector(".entry-flag");
      if(old) old.remove();
      if(r.indexOf(no) > -1 || p.indexOf(no) > -1){
        a.classList.add(r.indexOf(no) > -1 ? "is-read" : "is-plan");
        var sp = document.createElement("span");
        sp.className = "entry-flag";
        sp.textContent = r.indexOf(no) > -1 ? "在读" : "计划";
        a.appendChild(sp);
      }
    });
  }
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", markEntries);
  }else{ markEntries(); }
  document.addEventListener("wy:local", markEntries);
  window.addEventListener("storage", function(ev){ if(!ev.key || ev.key === LKEY) markEntries(); });

  window.WY = {
    CATS: CATS, ENTRIES: ENTRIES, SCENES: SCENES, SCENE_NAME: SCENE_NAME,
    STAGES: STAGES, STAGE_NAME: STAGE_NAME,
    sceneNames: sceneNames, stageNames: stageNames, hay: hay, byNo: byNo, setTheme: setTheme, local: local
  };
})();
