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

## 5. 自己做一版世界：把示例乡村换成「长岛民宿」

`templates/popup-island/` 是本仓库的**换世界实例** —— 用同一套管线，把一个山东长岛的海岛民宿村搭出来（3 栋红瓦石屋、石板路、海带架、码头与 6 条渔船、十边形灯塔、观景平台、纸模小人提桶走路）。

```
templates/popup-island/
├─ index.html     1329 B   importmap 已指向 ../../vendor/three.module.js
├─ scene.js      53 KB     你自己写的世界（唯一需要动的文件）
├─ harness.js    87 KB     上游骨架，原样拷贝，不改
└─ structures.js  8 KB     上游结构件，原样拷贝，不改
```

`harness.js` / `structures.js` 与 `popup-3d/` 里的是**同一个文件**（`diff` 为空），所以换世界**只需要重写 `scene.js`**。

> ⚠️ 上游没有 `popup-island` 这个目录，新建时务必把 `popup-3d/` 的两个骨架文件一起拷过去，否则页面 404 在 `harness.js` 上、白屏且 `window.__papercraft.ready` 永远为 false。`scripts/setup-vendor.sh` 已自动处理。

### 5.1 世界是怎么拼的

一份 `scene.js` 就四段：

1. **调色板** —— 从实物推导，不抄 gallery 的十六进制。长岛的北方海是灰绿不是旅游画里的蓝绿，山石是暖灰花岗岩，瓦是胶东红褐瓦，海带是墨绿；强调色只留给浮子的橙红、窗灯暖黄、沙滩伞。
2. **两条主导线** —— 岸线 `shoreX(z)` 与石板路 `laneX(z)`，都带正弦扰动，别写直线，直线一眼假。
3. **物件表 `K`** —— 16 种可复用件，每个返回 `[pts, paint]`：`pine / shrub / grass / kelp / rock / boulder / crate / barrel / buoy / flowers / rack / parasol / lounger / sign / net / boat / lantern`。
4. **`buildWorld()`** —— 先放地标（房子 → 台阶 → 码头 → 船 → 海带架 → 灯塔 → 观景台），再按**确定性种子**铺满中景与近景。

### 5.2 竖屏（1080×1920）的构图参数

横屏示例的默认视角在竖屏里会把村子挤到上半部、下方留四成空台面。实测可用的值：

```js
view: { pitch: 50, dist: 92, target: [1.5, 1.6, -19] }
```

再配一条近景规则：**下半场只放矮件，不放高件**，并且离小路中线 2.6 以内留空当走廊 —— 否则灌木/松树会把主角和路全挡住。

### 5.3 铺满用的确定性种子

```js
const cellSeed = (gx, gz, salt) =>
  Math.imul(Math.round(gx * 10), 73856093) ^
  Math.imul(Math.round(gz * 10), 19349663) ^
  Math.imul(salt, 83492791);

const lush = (x, z) => /* 四个正弦叠加，决定哪里密哪里疏 */;
```

好处是**每次刷新长出来的世界完全一样**，出图可复现；`lush()` 让疏密有节奏，不是均匀撒盐。

### 5.4 踩过的三个新坑

| 现象 | 真因 | 修法 |
| --- | --- | --- |
| 海带架远看像「悬空木板」 | 立柱宽度只有 0.22，远处糊掉只剩横梁 | 立柱加粗到 0.52，加顶梁 / 中横杆 / 落地横撑 / 两道斜撑 |
| 云影在画面左下是一大块黑斑 | `cloudShadows({count:4, alpha:0.13})` 太重 | 降到 `{count:2, alpha:0.05}` |
| 海面浪线读成「渔网 / 栅栏」 | 每 0.55 一条 × 3 条横排，太规整 | 改每 0.7 一条、随机跳过约 4 成、每条带 `tilt` 且长度随机 |

另外 `capture.py` 会刷大量 `warning: papercraft fromDrawing ... N separate parts; 7x% of the filled area was dropped` —— 这是 `fromDrawing` 的**预期提示**（多部件时取最大连通块），不影响出图。

### 5.5 跑起来

```bash
# 静态服务（必须先服 vendor，否则 three 加载不到）
python -m http.server -d <assets 目录> 8124
# 开 http://127.0.0.1:8124/templates/popup-island/        交互（WASD 走路）
#    ?still 定帧 / ?test 只放单件看材质 / ?size=1080x1920 换画幅
```

出图出片：

```bash
python scripts/capture.py "<assets 目录>" \
  --page templates/popup-island/index.html \
  --out frames-island overview --size 1080x1920

python scripts/capture.py "<assets 目录>" \
  --page templates/popup-island/index.html \
  --out frames-island "reel:video=8,30,w+d" --size 1080x1920
```

`video=秒数,帧率,按键` —— 按键用 `+` 连接（`w+d` = 前进+右移），这样视频里小人真的在走、瓦片和灌木在翻动。

![长岛民宿 · 1080x1920](media/island-1080x1920.jpg)

![8 秒竖屏片段](media/island-reel-8s.gif)

### 5.6 改成一部 15 秒开场片（`?film`）

静帧和「按一次走路」都不够用，店里要的是一条能直接发出去的竖屏片。做法是在 `scene.js` 末尾、`H.start()` **之前**加一段电影模式，用 `?film` 触发：

```js
const FILM = new URLSearchParams(location.search).has('film');
if (FILM) {
  const K = [[0.0, 1.5, 1.6, -19, 128, 50, 0], /* t,目标x,y,z,距离,俯角,偏航 */
             [2.6, 2.2, 1.7, -16, 112, 49, -2],
             [6.0, 6.0, 1.5,  -8,  82, 46, -7],
             [9.2,-3.0, 1.4, -11,  94, 44, 30],   // 摇向海
             [12.4,7.5, 1.5,  -6,  74, 45, -9],
             [15.0,2.0, 1.2,  -8, 152, 74,  6]];  // 拉开俯视，接折平
  H.setCameraController((t, dt, ctx) => { const p = camAt(t); ctx.setFocus(p[0], p[1], p[2]); });
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
  H.cue(3.2, () => key('KeyW', true));      // 小人穿村而过
  H.cue(6.2, () => key('KeyW', false));
  H.cue(13.0, () => { /* 整城折平 */ });
}
H.start();
```

四条实打实的坑：

1. **`H.setCameraController` 是唯一能接管相机的方式**。回调签名 `(time, dt, camCtx)`，`camCtx` 里有 `{ camera, target, post, lights, fitShadow, view, frame, shadowAt, setFocus }`，必须自己算位置后 `camera.lookAt(...)`，再 `ctx.setFocus(x,y,z)` 让移轴对焦跟过去。相机有 controller 时，鼠标拖拽和点击折平都会自动失效 —— 正好是影片要的。
2. **`H.cue(t, fn)` 在 `step(dt)` 里按 `time >= t` 触发一次**，`restart()` 只重置 `done` 不重注册。所以整条时间轴写在 `H.start()` 之前是对的；写在之后不会丢，但如果放在 `start()` 里同步执行就会漏。
3. **`H.setOpen(false)` 不适合当结尾**。它按 `h.order` 铺 `0.045s` 一把，几百张卡要铺十几秒 —— 15 秒片子里只折了最前面一小撮，而且镜头一动就穿帮。要自己按 `order` 压时间：
   ```js
   const hs = H.hinges.slice(), maxOrder = Math.max(...hs.map(h => h.order));
   for (const h of hs) H.fold(h, false, 0.05 + (maxOrder - h.order) * 0.075 + h.jit * 0.2);
   ```
   `h.jit` 是每张卡固定的抖动（`lean()*0.035`），同一个世界重放完全一致，可以放心用。
   系数别贪小：本世界 `order` 跨度约 2.1–18.6（16.5），写 0.0045 会让全部 482 张卡在 0.07 秒内同时合上，看起来像「啪一下消失」。**0.075 是实测舒服的值**（约 1.3 秒依次折完，正好卡在片尾）。
4. **键盘事件要合成**：`capture.py` 让英雄走路靠的是按键，在页内就是 `dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))`。键位表：`KeyW/ArrowUp=[0,-1]`、`KeyS=[0,1]`、`KeyA=[-1,0]`、`KeyD=[1,0]`。

出片命令（第一个参数仍是静态服务根目录）：

```bash
python scripts/capture.py "D:/dsh-lab/papercraft-lab/assets" \
  --page "templates/popup-island/index.html?film" \
  --out frames-film "film:video=15,24" --size 1080x1920 \
  --audio --lufs -16 --paper-gain 9
# → [h264 1080x1920 yuv420p 15.00 s + aac 48000 Hz 2 ch, 25.4 MB]
```

纸声默认极轻（`--audio` 只给 kit 自己的电平，实测 rms -58 dBFS）；`--paper-gain 9` 抬 9 dB 后仍然克制，适合做 bgm 底下的拟音层。要更响就继续加，别超过 15，会糊。

---

## 6. 已验证 / 未验证

**已验证**

- popup-3d 模板编译通过、无 console 报错、渲染出完整世界（522 pieces / 1229 prints）
- `window.__papercraft` hook 可调用（step / restart / look / spots / video 等 30 个键）
- capture.py 出 1080x1920 静帧，1024x1920 竖幅构图成立，移轴虚化正常
- capture.py 出 4 秒 MP4（WebCodecs + ffmpeg），帧数校验通过
- popup-2d 模板可渲染（无需 three）
- **自己写 scene.js 换世界成功**：`templates/popup-island/` 换出长岛民宿题材，1080x1920 静帧 + 8 秒竖屏 MP4（393 standing cards，hero 走步无穿模）
- 竖屏构图参数与近景铺法已定稿（见 §5.2 / §5.3）
- **15 秒竖屏开场片**：`?film` 电影模式（6 段相机关键帧 + 定时起步 + 结尾折平），1080x1920 / 24fps / H.264 + AAC 纸声，见 §5.6

**未验证**

- `measure.py` 门禁跑满、`ab_sheet.py` / `extract_cutouts.py`
- `--audio` 只验到「能出 AAC 音轨、频谱 <2.5kHz 占 95.5%」，没做主观听感对比；`--paper-gain 9` 在安静环境里仍偏轻
- 上游 `assets/gallery/` 的 6 个世界只做参照，未逐个跑
- 视频里「按推荐流程 vs 不按流程」的差异没有复测（上游视频里 Claude Code 32 分钟、DSH+Flash 未按流程 64 分钟）

---

## 7. 目录

```
papercraft-repro/
├─ README.md                     ← 本文件
├─ scripts/
│  ├─ setup-vendor.sh            克隆 + vendor three + 改 importmap
│  └─ run-captures.sh            出静帧 / 出片
├─ templates/
│  └─ popup-island/
│     ├─ index.html              入口（importmap 已本地化）
│     └─ scene.js                自己写的长岛民宿世界（唯一要改的文件）
└─ media/
   ├─ overview-1080x1920.jpg     示例乡村世界实测输出
   ├─ demo-4s.gif                示例乡村 4 秒片段
   ├─ island-1080x1920.jpg       长岛民宿 1080x1920 静帧
   ├─ island-reel-8s.gif         长岛民宿 8 秒竖屏片段
   ├─ island-film-15s.mp4        长岛民宿 15 秒竖屏开场（24fps + 纸声）
   └─ island-film-15s.gif        同上，2.5MB 预览版
```

---

出处：<https://github.com/xikhar/papercraft> · MIT · 本仓库只记录复刻本机的踩坑与验证，不含上游代码。
