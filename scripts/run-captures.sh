#!/usr/bin/env bash
# 用上游 capture.py 出静帧 / 出片
# 用法: bash run-captures.sh <assets 目录> [papercraft/skills/papercraft 目录]
set -euo pipefail

ASSETS="${1:?需要 assets 目录}"
SKILL="${2:-./papercraft-lab/papercraft/skills/papercraft}"
CAP="$SKILL/scripts/capture.py"
PAGE="templates/popup-3d/index.html"

[ -f "$CAP" ] || { echo "找不到 capture.py: $CAP"; exit 1; }

echo "==> 竖屏静帧 1080x1920 (review overview)"
python "$CAP" "$ASSETS" --page "$PAGE" --out frames overview --size 1080x1920

echo "==> 4 秒竖屏 MP4 (30fps, WebCodecs H.264 -> ffmpeg)"
python "$CAP" "$ASSETS" --page "$PAGE" --out frames "demo:video=4,30" --size 1080x1920

echo "==> 带声音（可选，慢）"
# python "$CAP" "$ASSETS" --page "$PAGE" --out frames "reel:video=4,30" --size 1080x1920 --audio

echo
echo "产物: $ASSETS/frames/{overview.png,demo.mp4}"
