# papercraft 复刻验证 · Reproduction Notes

复刻 / 本地化验证记录：**能不能在中文 Windows + 国内网络环境下，把 [xikhar/papercraft](https://github.com/xikhar/papercraft) 跑起来、并真的出图出片。**

结论：**能。** 全链路已在本机跑通（渲染 → 定帧 → 4 秒 MP4），只差三处「默认值在本机不成立」的坑，见下。

- 上游项目：<https://github.com/xikhar/papercraft> （MIT，SKILL.md v0.7.0）
- 验证日期：2026-11-30
- 验证环境：Windows 11 / Node v24.14.1 / Python 3.13.2 / ffmpeg 9.0.1 / numpy 2.5.1 / Pillow 12.1.1 / Playwright 已装

---

## 1. 这是什么

papercraft 不是一个库，是一个 **Agent Skill**：一套「纸艺风格立体小镇 / 立体书」的画面方法论（12 条材质模型 + 17 篇参考文档），加一套可直接 import 的渲染管线。

| 目录 | 作用 |
| --- | --- |
| `skills/papercraft/SKILL.md` | 主入口：材质模型 12 条、工作流程、验收标准 |
| `references/*.md` | 17 篇：构图(look)、结构(structures)、机制(mechanisms)、运动(motion)、世界(worlds)、调色板(palettes)、程序化建模(procedural-art)、画幅(formats)、图像生成(image-gen)、声音(sound)、纸 UI(paper-ui)、three.js、web-2d、引擎(engines)、流程(process)、画廊(gallery) |
| `assets/lib/` | 可直接 `import` 的管线：`paperkit-2d.js`、`paperkit-3d.js`、`paper-motion.js`、`paper-sound.js`、`paper-music.js`、`paper-life.js` |
| `assets/templates/popup-3d/` | **3D 模板**：`harness.js`（1008 行，固定骨架，别改） + `scene.js`（464 行，示例乡村世界，**要替换成你的世界**） |
| `assets/templates/popup-2d/` | **2D 模板**：`harness-2d.js` + `scene.js`（必须有 hero） |
| `assets/gallery/` | 6 个成品世界的参考图（只做审美参照，**禁止抄它们的十六进制色**） |
| `scripts/capture.py` | 确定性定帧/出片：走 `window.__papercraft` hook，固定时钟逐帧推进 |
| `scripts/measure.py` | 门禁：对 capture 出的图做尺寸/清晰带等复核 |

官方装法：`npx skills add xikhar/papercraft`，或把 `skills/papercraft/` 拷进 agent 的 skills 目录（兼容 Claude Code / Codex / Cursor / Gemini CLI / OpenCode）。

---

## 2. 三个坑（本机默认值不成立）

### 坑 1 · `cdn.jsdelivr.net` 连不通 → 页面全白

模板 `index.html:15` 的 importmap 默认指向：

```
"three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"
```

本机实测 `net::ERR_CONNECTION_RESET`。表现非常有迷惑性：**不是报错页，是一张干净的米黄底色 + 一行提示文字，连 `<canvas>` 都不存在**，很容易误判成「项目跑起来了只是没内容」。

可用镜像：`unpkg.com` / `cdn.staticfile.org` / `registry.npmmirror.com`。

### 坑 2 · 只下 `three.module.js` 会 404

three 0.187 的 `three.module.js` 内部 `from './three.core.js'`。只 vendor 一个文件 → `vendor/three.core.js` 404 → 依然没有 canvas。

必须两个都下：

```
three.module.js   658900 B
three.core.js    1474799 B
```

### 坑 3 · 模板必须在 http 下服务

`file://` 打开会因为 ES module + CORS 直接失败。用任意静态服务：

```
python -m http.server -d <assets 目录> 8124
# 然后开 http://127.0.0.1:8124/templates/popup-3d/
```

---

## 3. 五步复现

```bash
git clone --depth 1 https://github.com/xikhar/papercraft
cp -r papercraft/skills/papercraft/assets ./assets
mkdir -p assets/vendor
curl -sL https://unpkg.com/three@0.187.0/build/three.module.js -o assets/vendor/three.module.js
curl -sL https://unpkg.com/three@0.187.0/build/three.core.js   -o assets/vendor/three.core.js
# 改三处 importmap 的 three 指向（相对 index.html）
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js#../../vendor/three.module.js#' \
  assets/templates/popup-3d/index.html assets/templates/popup-3d/structures.html
python -m http.server -d assets 8124
```

打开 <http://127.0.0.1:8124/templates/popup-3d/?still> —— 应看到秋季乡村纸艺立体世界（房屋 / 树木 / 河流 / 码头 / 小人 / 移轴虚化）。

`scripts/setup-vendor.sh` 是上面这一段的脚本版。

### 出图

```bash
python scripts/capture.py <assets 目录> \
  --page templates/popup-3d/index.html \
  --out frames overview --size 1080x1920
```

实测输出：

```
[capture&size=1080x1920] build 5834 ms, pieces 522, 1229 prints 4482 ms (20.5 Mpx)
  | frame 1080x1920, fovY 34.3, mag 1.33, print x1.33
  hero: no card cuts into another, standing or walking
  -> frames\overview.png  (218 standing cards in frame)
```

![overview](media/overview-1080x1920.jpg)

### 出片

```bash
python scripts/capture.py <assets 目录> \
  --page templates/popup-3d/index.html \
  --out frames "demo:video=4,30" --size 1080x1920
```

实测输出：

```
demo: 120 frames through WebCodecs (quantizer) in 2.04 s (59 fps)
demo: -> frames\demo.mp4  [h264 1080x1920 yuv420p 4.00 s (silent), 5.72 MB]
```

视频走 Chrome WebCodecs H.264 硬件编码，再用 ffmpeg 重编码成各平台能吃的 H.264 High / yuv420p / BT.709 / +faststart。

![4 秒演示](media/demo-4s.gif)

### 画幅

`?size=1080x1920` 或 `?aspect=9:16` 换画幅，`?still` 固定机位。capture.py 的 `--size` 还支持 `1080p` / `4k` / `reel`(1080x1920) / `feed`(1080x1350) / `square` / `ultrawide` 等。

---

## 4. 它真正值钱的地方（12 条材质模型）

这套东西可用，靠的不是 three.js，是这 12 条把「纸」写成物理约束的规则：

1. **一切都是带厚度的平面**，形态只来自切 / 折 / 叠 / 插（树=十字插片，建筑=盒折，地面=单卡）
2. **死哑光**，无高光、无反射
3. **一盏低位侧主光** + 随世界着色的软阴影（永不灰黑）
4. 每张印刷是**小型分层拼贴**：3-5 个墨色、3+ 明度阶、1 个装饰、对比色点缀
5. **切边** = 细深棕线 + 受光侧浅高光（**禁止贴纸白边**）
6. **长焦微距俯视**：FOV 24-32°、俯角 40-55°、移轴景深带约 36-45% 清晰
7. **调色板必须从具体 brief 推导**，禁止抄 gallery 的十六进制
8. **密集块状可读**：100-250 件 / 约 20 种
9. 被踩 / 穿 / 入的结构必须**真 3D 建**（平台、坡道、台阶），不能是站立平面
10. **纸只绕折痕旋转**：8-15% 过冲、2-3 次抖动、约 1s 静止
11. 声音柔软稀疏
12. **世界要活**：3-5 种天气 / 飞物 / 烟 / 生物

第 5、6、7 条是最容易漏、也最决定「像不像纸」的三条。

---

## 5. 已验证 / 未验证

**已验证**

- popup-3d 模板编译通过、无 console 报错、渲染出完整世界（522 pieces / 1229 prints）
- `window.__papercraft` hook 可调用（step / restart / look / spots / video 等 30 个键）
- capture.py 出 1080x1920 静帧，1024x1920 竖幅构图成立，移轴虚化正常
- capture.py 出 4 秒 MP4（WebCodecs + ffmpeg），帧数校验通过
- popup-2d 模板可渲染（无需 three）

**未验证**

- 自己写 `scene.js` 换世界（只跑了示例乡村世界，没做替换）
- `--audio` 音轨、`measure.py` 门禁跑满、`ab_sheet.py` / `extract_cutouts.py`
- 上游 `assets/gallery/` 的 6 个世界只做参照，未逐个跑
- 视频里「按推荐流程 vs 不按流程」的差异没有复测（上游视频里 Claude Code 32 分钟、DSH+Flash 未按流程 64 分钟）

---

## 6. 目录

```
papercraft-repro/
├─ README.md                  ← 本文件
├─ scripts/
│  ├─ setup-vendor.sh         克隆 + vendor three + 改 importmap
│  └─ run-captures.sh         出静帧 / 出片
└─ media/
   └─ overview-1080x1920.jpg  capture.py 实测输出
```

---

出处：<https://github.com/xikhar/papercraft> · MIT · 本仓库只记录复刻本机的踩坑与验证，不含上游代码。
