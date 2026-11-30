#!/usr/bin/env bash
# papercraft 本地化：克隆上游 + vendor three + 改写 importmap
# 用法: bash setup-vendor.sh [目标目录]
# 默认目标: ./papercraft-lab
set -euo pipefail

LAB="${1:-./papercraft-lab}"
UPSTREAM="https://github.com/xikhar/papercraft"
THREE_VER="0.187.0"
MIRROR="${THREE_MIRROR:-https://unpkg.com}"   # cdn.jsdelivr.net 在国内多数网络不可达

echo "==> 1/4 clone $UPSTREAM"
if [ ! -d "$LAB/papercraft" ]; then
  git clone --depth 1 "$UPSTREAM" "$LAB/papercraft"
else
  echo "    已存在，跳过"
fi

echo "==> 2/4 copy assets (不直接改上游目录)"
rm -rf "$LAB/assets"
cp -r "$LAB/papercraft/skills/papercraft/assets" "$LAB/assets"
mkdir -p "$LAB/assets/vendor"

echo "==> 3/4 vendor three $THREE_VER from $MIRROR"
# three.module.js 内部 from './three.core.js'，两个都要下，否则 404 且页面静默全白
# 注意：unpkg 路径没有 /npm 前缀；npmmirror 才有（https://registry.npmmirror.com/three/0.187.0/files/build/...）
curl -fsSL "$MIRROR/three@$THREE_VER/build/three.module.js" -o "$LAB/assets/vendor/three.module.js"
curl -fsSL "$MIRROR/three@$THREE_VER/build/three.core.js"   -o "$LAB/assets/vendor/three.core.js"
ls -l "$LAB/assets/vendor/"

echo "==> 4/4 rewrite importmap (three -> ../../vendor/three.module.js)"
for f in \
  "$LAB/assets/templates/popup-3d/index.html" \
  "$LAB/assets/templates/popup-3d/structures.html"
do
  [ -f "$f" ] || continue
  sed -i "s#https://cdn.jsdelivr.net/npm/three@$THREE_VER/build/three.module.js#../../vendor/three.module.js#" "$f"
  grep -n 'importmap' "$f" || true
done
# popup-2d 是 Canvas 2D，不需要 three，通常无需改

# 本仓库自带的长岛民宿世界：把 index.html 与 scene.js 铺进去（harness/structures 上游已有）
# 注意：popup-island 的 harness.js / structures.js 必须从上游 popup-3d 复制过来
#（上游没有 popup-island 这个目录，只铺 index.html + scene.js 会 404：harness.js）
if [ -d "./templates/popup-island" ]; then
  ISL="$LAB/assets/templates/popup-island"
  mkdir -p "$ISL"
  cp ./templates/popup-island/index.html "$ISL/"
  cp ./templates/popup-island/scene.js   "$ISL/"
  cp "$LAB/assets/templates/popup-3d/harness.js"    "$ISL/" 2>/dev/null || true
  cp "$LAB/assets/templates/popup-3d/structures.js" "$ISL/" 2>/dev/null || true
  ls -l "$ISL/"
  echo "    已铺入 templates/popup-island/（长岛民宿世界）"
fi

echo
echo "完成。起静态服务后打开："
echo "  python -m http.server -d $LAB/assets 8124"
echo "  http://127.0.0.1:8124/templates/popup-3d/?still"
echo "  http://127.0.0.1:8124/templates/popup-island/?still   （长岛民宿世界）"
