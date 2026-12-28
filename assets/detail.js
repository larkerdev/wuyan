/* 悟言 · 详情页脚本（静态页 detail/<no>.html 与 detail.html?no=N 共用）
   朗读：浏览器语音合成，分段读、逐段高亮、可连播；另含在读/计划标记、复制链接、上下则键盘。 */
(function(){
  var params = new URLSearchParams(location.search);
  var BASE = document.body.getAttribute("data-base") || "./";   // 静态页在 detail/ 下，用 ../ 回根
  var noIn = (window.WY_PAGE && WY_PAGE.no) || params.get("no");
  var e = WY.byNo(noIn) || WY.byNo(1);
  var prev = WY.ENTRIES[e.no - 2];
  var next = WY.ENTRIES[e.no];
  var article = document.getElementById("article");

  document.title = e.title + " · 悟言";
  var desc = document.querySelector('meta[name="description"]');
  if(desc) desc.setAttribute("content", e.gist);

  if(!article.children.length) article.innerHTML =
    '<p class="detail-kicker"><a class="k-link" href="' + BASE + 'cat/' + e.cat + '.html"><b>' + e.catName + '</b></a> ／ '
      + e.scenes.map(function(id){
          return '<a class="k-link" href="' + BASE + 'scene/' + id + '.html">' + (WY.SCENE_NAME[id] || id) + '</a>';
        }).join('<span class="k-sep">·</span>')
      + ' ／ 第 ' + e.no + ' 则</p>'
      + '<p class="detail-where">常用于 '
      + e.stages.map(function(id){
          return '<a class="k-link" href="' + BASE + 'stage/' + id + '.html">' + (WY.STAGE_NAME[id] || id) + '</a>';
        }).join('<span class="k-sep">·</span>')
      + '</p>'
    + '<h1 class="detail-title">' + e.title + '</h1>'
    + '<div class="act-row">'
    + '<button class="act-btn" type="button" data-act="reading"></button>'
    + '<button class="act-btn" type="button" data-act="plan"></button>'
    + '</div>'
    + '<p class="detail-gist">' + e.gist + '</p>'
    + '<div class="blk"><h4>为什么</h4><p>' + e.explain + '</p></div>'
    + '<div class="story"><p>' + e.story + '</p></div>'
    + '<div class="blk todo"><h4>怎么做</h4><ol>' + e.todo.map(function(t){
        return '<li>' + t + '</li>';
      }).join("") + '</ol></div>'
    + '<div class="lesson"><span>启示</span><p>' + e.lesson + '</p></div>'
    + '<div class="detail-tools">'
    + '<button class="tool" id="copyLink">复制这一则的链接</button>'
    + '<button class="tool" id="again">再读一则</button>'
    + '<button class="tool print-btn" type="button" onclick="window.print()">打印这一则</button>'
    + '</div>'
    + '<nav class="detail-nav">'
    + (prev ? '<a href="' + BASE + 'detail/' + prev.no + '.html"><i>上一则</i><b>' + prev.title + '</b></a>' : '<span></span>')
    + (next ? '<a class="nx" href="' + BASE + 'detail/' + next.no + '.html"><i>下一则</i><b>' + next.title + '</b></a>' : '<span></span>')
    + '</nav>';

  /* ---- 标记在读 / 加入计划（只存本机） ---- */
  var actBtns = [].slice.call(article.querySelectorAll(".act-btn"));
  function paintAct(){
    actBtns.forEach(function(b){
      var k = b.getAttribute("data-act");
      var on = WY.local.has(k, e.no);
      b.classList.toggle("on", on);
      b.textContent = k === "reading"
        ? (on ? "● 在读" : "标记在读")
        : (on ? "● 已在计划" : "加入计划");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  actBtns.forEach(function(b){
    b.addEventListener("click", function(){
      WY.local.toggle(b.getAttribute("data-act"), e.no);
      paintAct();
    });
  });
  paintAct();

  /* ---- 复制 / 换一则 ---- */
  document.getElementById("copyLink").addEventListener("click", function(ev){
    var btn = ev.currentTarget;
    var url = location.origin + location.pathname + location.search;
    var done = function(){
      var t = btn.textContent;
      btn.textContent = "已复制";
      setTimeout(function(){ btn.textContent = t; }, 1400);
    };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(done, done);
    }else{
      var ta = document.createElement("textarea");
      ta.value = url; document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); }catch(err){}
      document.body.removeChild(ta); done();
    }
  });
  document.getElementById("again").addEventListener("click", function(){
    var pick = e.no;
    while(pick === e.no && WY.ENTRIES.length > 1){ pick = 1 + Math.floor(Math.random() * WY.ENTRIES.length); }
    location.href = BASE + "detail/" + pick + ".html";
  });

  /* ---- 键盘：← 上一则 / → 下一则 ---- */
  document.addEventListener("keydown", function(ev){
    if(/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if(ev.key === "ArrowLeft" && prev) location.href = BASE + "detail/" + prev.no + ".html";
    if(ev.key === "ArrowRight" && next) location.href = BASE + "detail/" + next.no + ".html";
  });

  /* ================= 朗读（浮动按钮） ================= */
  var fab = document.getElementById("fab");
  if(!window.speechSynthesis){ fab.remove(); return; }
  fab.hidden = false;

  var fabPlay = document.getElementById("fabPlay");
  var fabMore = document.getElementById("fabMore");
  var fabPanel = document.getElementById("fabPanel");
  var fabRing = document.getElementById("fabRing");
  var fStop = document.getElementById("fStop");
  var fRate = document.getElementById("fRate");
  var fAuto = document.getElementById("fAuto");
  var fStat = document.getElementById("fStat");
  var RING_C = 2 * Math.PI * 26;
  var ttsLive = document.getElementById("ttsLive");
  function announce(msg){ if(ttsLive) ttsLive.textContent = msg; }

  fabRing.style.strokeDasharray = RING_C.toFixed(1);
  fabRing.style.strokeDashoffset = RING_C.toFixed(1);

  var V = {
    segs: [], i: 0, playing: false, paused: false, token: 0,
    rate: parseFloat(localStorage.getItem("wuyan-rate") || "1") || 1,
    auto: localStorage.getItem("wuyan-auto") !== "0",
    voice: null
  };
  var RATES = [0.9, 1, 1.15, 1.3];
  function rateLabel(){ return (V.rate === 1 ? "1.0" : String(V.rate)) + "×"; }

  function pickVoice(){
    var vs = window.speechSynthesis.getVoices() || [];
    V.voice = vs.filter(function(v){ return /^zh[-_]CN/i.test(v.lang); })[0]
      || vs.filter(function(v){ return /^zh/i.test(v.lang); })[0] || null;
  }
  pickVoice();
  if(window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
  else window.speechSynthesis.onvoiceschanged = pickVoice;

  function collect(){
    V.segs = [].slice.call(article.querySelectorAll('.detail-title, .detail-gist, .blk:not(.todo) p, .story p, .todo li, .lesson p'));
    return V.segs;
  }

  function paint(){
    var active = V.playing || V.paused;
    V.segs.forEach(function(n, k){ n.classList.toggle("speaking", k === V.i && active); });

    fab.classList.toggle("playing", V.playing && !V.paused);
    fab.classList.toggle("paused", V.paused);
    fabPlay.setAttribute("aria-pressed", String(V.playing && !V.paused));
    fabPlay.setAttribute("aria-label", V.playing && !V.paused ? "暂停朗读" : (V.paused ? "继续朗读" : "朗读这一则"));

    /* 进度环：读完一段走一格 */
    var done = active ? (V.i + (V.playing ? 0 : 1)) : 0;
    var p = V.segs.length ? done / V.segs.length : 0;
    fabRing.style.strokeDashoffset = (RING_C * (1 - p)).toFixed(1);

    if(fStat) fStat.textContent = V.segs.length ? (active ? (V.i + 1) + " / " + V.segs.length : "共 " + V.segs.length + " 段") : "";
    if(V.segs[V.i] && V.playing) V.segs[V.i].scrollIntoView({block:"center", behavior:"smooth"});
  }

  function stop(){
    V.token++; V.playing = false; V.paused = false; V.i = 0;
    try{ window.speechSynthesis.cancel(); }catch(err){}
    paint();
  }

  function speakAt(i){
    if(i >= V.segs.length){ finish(); return; }
    V.i = i; V.playing = true; V.paused = false;
    var node = V.segs[i];
    var text = (node.parentNode && node.parentNode.classList && node.parentNode.classList.contains("lesson") ? "启示。" : "")
      + node.textContent.trim();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = V.rate;
    if(V.voice) u.voice = V.voice;
    var my = ++V.token;
    u.onend = function(){
      if(my !== V.token || !V.playing || V.paused) return;
      speakAt(i + 1);
    };
    u.onerror = function(){ if(my === V.token){ V.playing = false; paint(); } };
    window.speechSynthesis.speak(u);
    paint();
    if(i === 0) announce("开始朗读，共 " + V.segs.length + " 段");
  }

  function finish(){
    V.playing = false;
    V.segs.forEach(function(n){ n.classList.remove("speaking"); });
    if(V.auto && next){
      location.href = BASE + "detail/" + next.no + ".html?play=1";
      return;
    }
    V.i = 0;
    paint();
    if(fStat) fStat.textContent = "读完";
    announce("本则已读完");
  }

  function toggle(){
    if(!V.segs.length) collect();
    if(V.playing && !V.paused){                 // 暂停：cancel + 记住段位，兼容移动端
      V.token++; V.playing = false; V.paused = true;
      try{ window.speechSynthesis.cancel(); }catch(err){}
      paint();
      announce("已暂停，停在第 " + (V.i + 1) + " 段");
      return;
    }
    if(V.paused){ V.paused = false; speakAt(V.i); return; }
    speakAt(0);
    closePanel();
  }

  fabPlay.addEventListener("click", toggle);

  fabMore.addEventListener("click", function(ev){
    ev.stopPropagation();
    var open = fabPanel.hidden;
    fabPanel.hidden = !open;
    fabMore.setAttribute("aria-expanded", String(open));
  });
  fabPanel.addEventListener("click", function(ev){ ev.stopPropagation(); });
  document.addEventListener("click", function(){ closePanel(); });
  function closePanel(){
    fabPanel.hidden = true;
    fabMore.setAttribute("aria-expanded", "false");
  }

  fStop.addEventListener("click", function(){ stop(); closePanel(); });
  fRate.addEventListener("click", function(){
    var k = RATES.indexOf(V.rate); k = (k + 1) % RATES.length;
    V.rate = RATES[k];
    fRate.textContent = rateLabel();
    try{ localStorage.setItem("wuyan-rate", String(V.rate)); }catch(err){}
    if(V.playing && !V.paused) speakAt(V.i);    // 换速重读当前段
  });
  fAuto.addEventListener("click", function(){
    V.auto = !V.auto;
    fAuto.setAttribute("aria-pressed", String(V.auto));
    try{ localStorage.setItem("wuyan-auto", V.auto ? "1" : "0"); }catch(err){}
  });

  /* 空格：播放 / 暂停（焦点不在输入框时） */
  document.addEventListener("keydown", function(ev){
    if(ev.code !== "Space") return;
    if(/INPUT|TEXTAREA|BUTTON|A/.test(document.activeElement.tagName)) return;
    ev.preventDefault();
    toggle();
  });

  /* 初始化 */
  fRate.textContent = rateLabel();
  fAuto.setAttribute("aria-pressed", String(V.auto));
  collect();
  paint();

  /* 从上一则连播过来时自动开始 */
  if(params.get("play") === "1"){
    setTimeout(function(){ speakAt(0); }, 150);
  }
})();
