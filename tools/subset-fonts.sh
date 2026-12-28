#!/usr/bin/env bash
# 重跑字体子集：把 Noto Serif/Sans SC 按本站实际用字裁成 woff2，输出到 assets/fonts/
# 用法：bash tools/subset-fonts.sh
# 依赖：python3 + fontTools + brotli（pip install fonttools brotli）、curl
set -e
cd "$(dirname "$0")/.."

TMP="$(mktemp -d)"
echo "临时目录：$TMP"

echo "1/3 收集用字（全部 html + data.js + assets/*.js）"
python3 - "$TMP" <<'PY'
import glob, sys
tmp = sys.argv[1]
chars = set()
for f in glob.glob("**/*.html", recursive=True) + ["data.js"] + glob.glob("assets/*.js"):
    chars |= set(open(f, encoding="utf-8").read())
text = "".join(sorted(c for c in chars if ord(c) >= 0x20))
open(tmp + "/chars.txt", "w", encoding="utf-8").write(text)
cjk = sum(1 for c in text if "\u4e00" <= c <= "\u9fff")
print(f"   用字 {len(text)} 个（汉字 {cjk}）")
PY

echo "2/3 下载原始字体（fontsource chinese-simplified 子集）"
base="https://cdn.jsdelivr.net/npm"
curl -sL -o "$TMP/serif-400.woff2" "$base/@fontsource/noto-serif-sc@5.0.0/files/noto-serif-sc-chinese-simplified-400-normal.woff2"
curl -sL -o "$TMP/serif-600.woff2" "$base/@fontsource/noto-serif-sc@5.0.0/files/noto-serif-sc-chinese-simplified-600-normal.woff2"
curl -sL -o "$TMP/sans-400.woff2"  "$base/@fontsource/noto-sans-sc@5.0.0/files/noto-sans-sc-chinese-simplified-400-normal.woff2"
for f in "$TMP"/*.woff2; do
  [ "$(stat -c%s "$f")" -gt 500000 ] || { echo "   下载失败：$f"; exit 1; }
done

echo "3/3 子集化"
mkdir -p assets/fonts
for spec in serif-400:noto-serif-sc-400 serif-600:noto-serif-sc-600 sans-400:noto-sans-sc-400; do
  src="${spec%%:*}.woff2"
  out="assets/fonts/${spec#*:}.woff2"
  pyftsubset "$TMP/$src" --text-file="$TMP/chars.txt" --flavor=woff2 \
    --layout-features='kern,liga,ccmp' --output-file="$out"
  echo "   $out  $(du -h "$out" | cut -f1)"
done

echo "完成。记得 node tools/make-pages.js 重生成页面。"
