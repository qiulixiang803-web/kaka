# 咔卡 Kaka · 饮食手帐（Demo）

拍一张 → 识别食物 → 自动抠图成贴纸 → 在手帐页上自由排版 → 导出分享 → 搭子陪聊 → 小队互相见证。
只记录事实，不计算任何数值，不评判。

## 启动

```bash
npm install
npm run build && npm start      # http://localhost:3000
# 开发：npm run dev
```

其他脚本：

| 命令 | 作用 |
|---|---|
| `npm run lint` | ESLint |
| `npm run check:copy` | 红线文案检查（`scripts/check-copy.mjs`） |
| `npm test` | vitest（`calcEnergy` 等） |
| `npm run e2e -- http://localhost:3000` | Playwright 端到端冒烟 + 截图（需先 `npx playwright install chromium`） |
| `npm run gen:assets` | 重新生成种子 SVG 贴纸与 PWA 图标 |

## 环境变量 / Demo 模式

复制 `.env.example` 为 `.env.local` 并按需填写。所有 Key 只在服务端读取（Route Handler），不会暴露给前端。

- `VISION_*`：OpenAI 兼容的多模态接口，用于 `POST /api/vision` 识别食物。8 秒超时或 zod 校验失败自动回退本地 mock。
- `CHAT_*`：OpenAI 兼容的对话接口，用于 `POST /api/chat`。失败回退本地规则引擎。真实模型和规则引擎的回复都会过输出过滤（≤60 字、≤1 问、禁用词替换为安全兜底句）。
- `REMOVE_BG_API_KEY`：可选的服务端抠图。

**一个 Key 都不配时就是 Demo 模式**：全流程可用，顶部显示「Demo 模式」小标签。前端通过 `GET /api/status` 判断。

## 抠图与许可

抠图三级兜底（`src/lib/cutout.ts`）：服务端 remove.bg → 浏览器端 `@imgly/background-removal`（动态加载，首次从其 CDN 下载模型，20 秒超时）→ 圆角/圆形裁切。修边页可用橡皮擦/恢复画笔修改遮罩。

> ⚠️ `@imgly/background-removal` 为 **AGPL-3.0**。演示可用，商用需购买授权或换成服务端抠图。
> 这是唯一的外部网络资源；其余图片、字体（霞鹜文楷，npm 包 `lxgw-wenkai-webfont` 本地引入）、插画全部在本地。

## 页面清单与路由

| 路由 | 页面 | 状态 |
|---|---|---|
| `/onboarding` | 引导 3 步（昵称头像 / 选搭子+试聊 / 小目标） | ✓ |
| `/` | 今日：问候、手动天气、目标卡、早午晚加餐时间轴、编辑/删除记录 | ✓ |
| `/record/new` | 拍照 / 相册 / 只写文字 | ✓ |
| `/record/confirm` | 识别结果：改名、删除、合并、手动添加、我常吃 + 补充信息 | ✓ |
| `/record/cutout` | 抠图三级兜底 + 修边（橡皮擦/恢复/笔刷/撤销，原图/抠图/圆形） | ✓ |
| `/record/done` | 贴纸 spring 落下 + 搭子一句话 | ✓ |
| `/journal` | 手帐 日 / 周 / 月 | ✓ |
| `/journal/[periodKey]/edit` | 手帐编辑器（react-konva） | ✓ |
| `/journal/[periodKey]/export` | 导出 PNG / 3:4 分享卡 | ✓（月册 PDF 标注「即将上线」） |
| `/buddy` | 搭子聊天：3 角色、快捷指令、表情包、草稿卡、安全模式 | ✓ |
| `/team` `/team/join` `/team/create` `/team/leaderboard` | 小队首页 / 加入 / 创建 / 4 Tab 排行榜 | ✓ |
| `/team/member/[id]` | 队友主页 | ✓（P1） |
| `/goals` `/goals/[id]` `/goals/edit` | 目标列表 / 详情 / 新建编辑 | ✓ |
| `/weight` | 体重（私密，可关闭） | ✓ |
| `/settings` | 资料、搭子、通知偏好、隐私、水印、导出 JSON、清空数据、非医疗声明 | ✓ |
| `/journal/collection` `/buddy/persona` `/buddy/style` `/buddy/memory` `/report` | P1 | 未做，界面上没有入口 |

## 目录

```
src/app/            路由页面与 api（status / vision / chat / remove-bg）
src/components/     app-shell、common、journal/（画布、编辑器、导出）、record/（修边）
src/lib/            recognize、cutout、sticker、export、journal、records、chat-engine、filters、energy(+test)
src/db/             dexie 表（images / stickers / entries / journalPages / meta）与种子数据
src/store/          zustand：app（persist，小体积结构化数据）、record（记录流程草稿，sessionStorage）
src/data/           食物库（只有名称/类别/emoji）、角色话术、纸张/胶带/装饰/头像/表情包 SVG、模板、安全词
scripts/            check-copy.mjs、gen-assets.mjs、e2e.mjs
```

存储约定：图片一律以 Blob 存 IndexedDB；localStorage 只存小体积状态。

## 进度

- **M1 骨架**：Next 15 + Tailwind v4 + shadcn，视觉 token、手机框、底部导航、dexie 表、种子数据（3 天 6 条记录、12 张 SVG 贴纸、6 人小队、2 个目标、8 条体重）、check-copy。验证：`npm run build && npm run lint && npm run check:copy`。
- **M2 记录链路**：压缩（长边 1600，WebP/JPEG）→ IndexedDB → 识别 → 确认页 → 抠图三级兜底 → 修边 → 模切白边贴纸 → 落下动效 → 今日时间轴。验证：今日页点相机，选一张图走完，刷新后记录仍在。
- **M3 手帐编辑器与导出**：Transformer 拖拽/缩放/旋转、层级/复制/锁定/删除、文字（3 种字体）、8 款胶带、5 色便签、18 个装饰、6 款代码生成纸张 + 12 色 + 自定义色 + 上传图片（透明度）、4 款边框、3 个模板、改名同步、撤销/重做（50 步）、1 秒防抖自动保存、导出 1080×1920 PNG 与 1080×1440 分享卡；周页、月页。验证：编辑器内操作后刷新，排版还在；导出页点「导出 PNG」。
- **M4 搭子**：3 角色 × 6 意图 × 4 时段规则引擎、`/api/chat`、输出过滤、草稿卡、安全模式（12356 / 120 / 110）。验证：聊天输入「我中午吃了牛肉面」「我想催吐」。
- **M5 小队**：首页头像墙、催一下（每人每天 1 次）、鼓励、打卡（带队徽贴纸、可隐身）、创建（6 位口令）、`KAKA88` 加入、4 Tab 排行榜、隐藏排名、`calcEnergy` 单测。验证：`npm test`；`/team/join` 输入 KAKA88。
- **M6 目标、体重、设置、引导**：8 个模板 + 自定义（频率/起止/可见性）、周圆点、连续天数、7/21/66 天庆祝；体重数字键盘 + SVG 平滑曲线；设置全部开关；引导 3 步。
- **M7 收尾**：P1 做了队友主页；README；Playwright 端到端 24 项全部通过，截图见 `docs/screenshots/`。

## 验收方法

`npm run e2e` 会逐项自动验证并打印 ✓/✗（最近一次 24/24 通过）：

| 验收项 | 验证方法 |
|---|---|
| install/build/start 一次成功，check:copy 通过 | 依次执行命令 |
| 无 Key 全流程 | e2e：引导 → 相册选图 → 识别 → 抠图 → 贴纸 → 编辑 → 导出 |
| 3 秒内出物品清单；改名/删除/手动添加；识别为空也能记 | e2e 计时；确认页把物品全删掉仍可「记下来」 |
| 抠图失败自动降级 | 断网后记录一餐：提示「先帮你裁成圆角贴纸」，贴纸有白边 |
| 修边画笔 | e2e：橡皮擦涂抹后「撤销」可点 |
| 编辑器能力 | e2e：加文字/胶带/便签、换背景边框、撤销重做、层级浮层 |
| 改名同步 | 编辑器选中食物贴纸 →「改名」→ 回今日页看到新名字 |
| 导出 1080×1920、字体正确、手机保存 | e2e 读 PNG 头校验尺寸；手机上走 `navigator.share`，iOS 回退为长按保存预览 |
| 刷新不丢 | e2e reload；或手动关掉浏览器再打开 |
| 3 角色语气不同、≤60 字、≤1 问 | e2e 对「今天好累」比较三条回复 |
| 草稿卡 / 安全模式 | e2e |
| 小队 / KAKA88 / 榜单无体重食量 / calcEnergy | e2e + `npm test` |
| 目标创建打卡、断签文案 | `/goals/edit` 新建；断签时显示「断了也没关系，今天继续就好。」 |
| 体重可录入可关闭；小队看不到 | `/weight` 录入；设置关闭后入口消失 |
| 配错 Key 自动降级 | 在 `.env.local` 填一个错误 Key，识别和聊天仍正常（走 mock / 规则引擎） |
| 390×844 无横向滚动、安全区 | e2e 检查 scrollWidth；`viewport-fit=cover` + `env(safe-area-inset-*)` |
| 无 alert、无白屏、无付费弹窗、非医疗声明 | 全局无 alert/confirm/prompt；有 `error.tsx` / `not-found.tsx`；设置 → 关于 |

## 产品说明（应用商店 / 分享用）

**咔卡 Kaka：拍一张，贴一页。**
想好好吃饭，又不想被数字审判？咔卡只帮你记下「吃了什么」。拍张照片，它会认出食物、自动剪成带白边的贴纸，落进今天的手帐页。你可以像摆弄真正的纸质手帐一样拖动、旋转、叠放贴纸，配上手写字、胶带和便签，换方格纸、牛皮纸或自己的照片当背景，再一键导出成适合发朋友圈的长图。

三位性格不同的饭搭子陪你聊天：元气的糯米、嘴硬心软的阿盐、温柔的沈叙。累了有人接住，记录一餐也只需要说一句话。拉上 3–8 个朋友组成小队，每天点亮头像、互送小花，一起把饭好好吃下去。

咔卡不计算任何数字，不打分，不评价身材。这里只有你和你的每一顿饭。
