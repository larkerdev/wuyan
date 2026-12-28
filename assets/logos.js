/* 悟言 · 可选 logo 六款（单一源：生成器 require 它渲染面板预览，浏览器加载它供设置面板注入 .seal）
   全部 viewBox 0 0 100 100、尺寸自适应；印色用 currentColor（随主题 accent），反白用 var(--paper)，墨字用 var(--ink）。
   默认 = a（与旧版 CSS 双线方印视觉一致）。 */
(function (root) {
  var SERIF = 'font-family:var(--serif);font-weight:600';
  var LOGOS = [
    {
      id: "a",
      name: "方印双线",
      hint: "现状修版：空心方印，内线更细，字略放大",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="3" width="94" height="94" rx="13" fill="none" stroke="currentColor" stroke-width="4.4"/><rect x="12" y="12" width="76" height="76" rx="7" fill="none" stroke="currentColor" stroke-width="2" opacity=".42"/><text x="50" y="68" text-anchor="middle" style="' + SERIF + '" font-size="47" fill="currentColor">悟</text></svg>'
    },
    {
      id: "b",
      name: "朱底白字",
      hint: "实心朱印、白字阴刻，小尺寸最清楚",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="12" fill="currentColor"/><text x="50" y="68" text-anchor="middle" style="' + SERIF + '" font-size="48" fill="var(--paper)">悟</text></svg>'
    },
    {
      id: "c",
      name: "圆印",
      hint: "书画圆印的路子，比方印柔软",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="4.2"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1.8" opacity=".4"/><text x="50" y="68" text-anchor="middle" style="' + SERIF + '" font-size="46" fill="currentColor">悟</text></svg>'
    },
    {
      id: "d",
      name: "竖长双字",
      hint: "悟言两字都入印，像一方藏书印",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="24" y="4" width="52" height="92" rx="8" fill="currentColor"/><text x="50" y="44" text-anchor="middle" style="' + SERIF + '" font-size="34" fill="var(--paper)">悟</text><text x="50" y="82" text-anchor="middle" style="' + SERIF + '" font-size="34" fill="var(--paper)">言</text></svg>'
    },
    {
      id: "e",
      name: "墨字朱点",
      hint: "去边框，一个墨字加一枚朱点",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="46" y="76" text-anchor="middle" style="' + SERIF + '" font-size="66" fill="var(--ink)">悟</text><circle cx="84" cy="30" r="7" fill="currentColor"/></svg>'
    },
    {
      id: "f",
      name: "阳文内线",
      hint: "朱底白字再加一圈白内线，有压印层次",
      svg: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="3" width="94" height="94" rx="13" fill="currentColor"/><rect x="11" y="11" width="78" height="78" rx="8" fill="none" stroke="var(--paper)" stroke-width="2" opacity=".5"/><text x="50" y="68" text-anchor="middle" style="' + SERIF + '" font-size="46" fill="var(--paper)">悟</text></svg>'
    }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = LOGOS;
  if (root && root.document) root.WY_LOGOS = LOGOS;
})(typeof window !== "undefined" ? window : null);
