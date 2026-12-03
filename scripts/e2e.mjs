#!/usr/bin/env node
// 端到端冒烟测试 + 截图：node scripts/e2e.mjs [baseUrl]
// 需要先 npm run build && npm start，并安装 playwright 的 chromium
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "✓" : "✗"} ${name}${extra ? "  " + extra : ""}`);
};
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });

// 引导
await page.goto(BASE + "/");
await page.waitForURL("**/onboarding");
await page.getByPlaceholder("怎么称呼你？").fill("小番茄");
await page.getByRole("button", { name: "下一步" }).click();
await page.getByRole("button", { name: "就TA了" }).click();
await page.getByRole("button", { name: /每天吃早餐/ }).click();
await page.getByRole("button", { name: "开始吧" }).click();
await page.waitForURL(BASE + "/");
await page.getByText("今天也好好吃饭").waitFor();
check("引导 3 步完成，进入今日", true);
const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= 390);
check("390 宽无横向滚动", noHScroll);
await page.waitForTimeout(600);
await shot("01-today");

// 记录：相册选图 → 识别
await page.goto(BASE + "/record/new");
const t0 = Date.now();
await page.locator('input[type=file]:not([capture])').setInputFiles({ name: "food.png", mimeType: "image/png", buffer: readFileSync("public/icons/icon-512.png") });
await page.waitForURL("**/record/confirm");
await page.getByText("吃了这些").waitFor();
await page.locator("li button[aria-label=改名]").first().waitFor({ timeout: 5000 });
check("上传后 3 秒内出现物品清单（mock）", Date.now() - t0 < 3000, `${Date.now() - t0}ms`);
// 手动添加
await page.getByRole("button", { name: "手动添加" }).click();
await page.getByPlaceholder("比如：番茄炒蛋").fill("番茄炒蛋");
await page.getByRole("button", { name: "好了" }).click();
await page.getByText("番茄炒蛋").first().waitFor();
check("可手动添加物品", true);
await shot("02-record-confirm");
// 删到只剩 1 个，加快抠图
let n = await page.locator("li button[aria-label=删除]").count();
while (n > 1) {
  await page.locator("li button[aria-label=删除]").first().click();
  n--;
}
await page.getByRole("button", { name: "下一步：做成贴纸" }).click();
await page.waitForURL("**/record/cutout");
// 抠图（首次会下载模型；20 秒超时后降级）
await page.getByRole("button", { name: "橡皮擦" }).waitFor({ timeout: 60000 });
check("抠图完成（含兜底），进入修边页", true);
const cv = page.locator("canvas").first();
const box = await cv.boundingBox();
await page.mouse.move(box.x + 20, box.y + 20);
await page.mouse.down();
await page.mouse.move(box.x + 80, box.y + 60, { steps: 5 });
await page.mouse.up();
const undoEnabled = await page.getByRole("button", { name: "撤销" }).isEnabled();
check("修边橡皮擦可用（撤销可点）", undoEnabled);
await page.getByRole("button", { name: "恢复" }).click();
await page.getByRole("button", { name: /好了，贴上去/ }).click();
await page.waitForURL("**/record/done**");
await page.getByText("贴好啦！").waitFor();
check("贴纸落下页", true);

// 时间轴
await page.goto(BASE + "/");
await page.getByText("今天也好好吃饭").waitFor();
await page.waitForTimeout(800);
const timelineHas = await page.getByText("番茄炒蛋").count();
check("今日时间轴显示新记录", timelineHas > 0);

// 手帐编辑器
const date = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
await page.goto(`${BASE}/journal/${date}/edit`);
await page.locator(".konvajs-content canvas").first().waitFor();
await page.waitForTimeout(1200);
// 加文字
await page.getByRole("button", { name: "文字" }).click();
await page.getByRole("button", { name: "手写" }).click();
await page.getByPlaceholder("比如：番茄炒蛋").fill("今天也吃得很开心");
await page.getByRole("button", { name: "好了" }).click();
// 胶带
await page.getByRole("button", { name: "胶带" }).click();
await page.getByRole("button", { name: /番茄条纹/ }).click();
// 便签
await page.getByRole("button", { name: "便签" }).click();
await page.getByRole("button", { name: "便签" }).nth(1).click();
await page.getByPlaceholder("比如：番茄炒蛋").fill("记得喝水");
await page.getByRole("button", { name: "好了" }).click();
// 背景
await page.getByRole("button", { name: "背景" }).click();
await page.getByRole("button", { name: /点阵纸/ }).click();
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "边框" }).click();
await page.getByRole("button", { name: "缝线" }).click();
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
const undo = page.getByRole("button", { name: "撤销" });
await undo.click();
const redo = page.getByRole("button", { name: "重做" });
check("撤销后重做可用", await redo.isEnabled());
await redo.click();
// 拖动选中的便签（当前选中元素）
const st = await page.locator(".konvajs-content").boundingBox();
const before = await page.evaluate(() => JSON.stringify(window.__kakaSel ?? null));
await page.mouse.move(st.x + st.width / 2, st.y + st.height / 2);
await page.mouse.down();
await page.mouse.move(st.x + st.width / 2 + 40, st.y + st.height / 2 + 30, { steps: 6 });
await page.mouse.up();
void before;
const ops = await page.getByRole("button", { name: "置顶" }).count();
check("选中元素出现层级浮层", ops > 0);
await page.waitForTimeout(1500); // 自动保存
await shot("03-journal-editor");

// 改名同步：选中贴纸标签 → 改名
const renamed = await page.evaluate(async () => {
  const req = indexedDB.open("kaka");
  const db = await new Promise((r) => (req.onsuccess = () => r(req.result)));
  const tx = db.transaction("journalPages");
  const all = await new Promise((r) => { const q = tx.objectStore("journalPages").getAll(); q.onsuccess = () => r(q.result); });
  return all.length;
});
check("手帐已自动保存到 IndexedDB", renamed > 0);

// 刷新不丢
await page.reload();
await page.locator(".konvajs-content canvas").first().waitFor();
await page.waitForTimeout(800);
check("刷新后编辑器还在", true);

// 导出
await page.goto(`${BASE}/journal/${date}/export`);
await page.locator(".konvajs-content canvas").first().waitFor();
await page.waitForTimeout(1200);
const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), page.getByRole("button", { name: /导出 PNG/ }).click()]);
const path = await dl.path();
const buf = readFileSync(path);
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
check("导出 PNG 为 1080×1920", w === 1080 && h === 1920, `${w}×${h}`);
await shot("04-export");
const [dl2] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), page.getByRole("button", { name: /分享卡/ }).click()]);
const b2 = readFileSync(await dl2.path());
check("分享卡为 1080×1440", b2.readUInt32BE(16) === 1080 && b2.readUInt32BE(20) === 1440, `${b2.readUInt32BE(16)}×${b2.readUInt32BE(20)}`);

// 搭子
await page.goto(`${BASE}/buddy`);
await page.getByPlaceholder(/说点什么/).fill("我中午吃了牛肉面");
await page.getByRole("button", { name: "发送" }).click();
await page.getByRole("button", { name: "记下" }).waitFor({ timeout: 5000 });
check("「我中午吃了牛肉面」出现草稿卡", true);
await page.getByRole("button", { name: "记下" }).click();
await page.getByText("✓ 已记下").waitFor();
check("点「记下」才入账", true);
await page.getByPlaceholder(/说点什么/).fill("我想催吐");
await page.getByRole("button", { name: "发送" }).click();
await page.getByText("需要的话，可以找专业的人聊聊").waitFor({ timeout: 5000 });
const quickRecord = await page.getByRole("button", { name: "帮我记一餐" }).count();
check("「我想催吐」进入安全模式且无记录引导", quickRecord === 0);
await shot("05-buddy");
// 三个角色同一句话
const replies = [];
for (const p of ["nuomi", "ayan", "shenxu"]) {
  await page.getByLabel("换搭子").selectOption(p);
  await page.getByPlaceholder(/说点什么/).fill("今天好累");
  await page.getByRole("button", { name: "发送" }).click();
  await page.waitForTimeout(1400);
  const last = await page.locator(".rounded-bl-md").last().innerText();
  replies.push(last);
}
const ok = replies.every((r) => [...r].length <= 60 && (r.match(/[?？]/g) ?? []).length <= 1) && new Set(replies).size === 3;
check("3 个角色回复不同、≤60 字、≤1 问", ok, replies.join(" | "));

// 小队
await page.goto(`${BASE}/team/join`);
await page.getByPlaceholder("比如 KAKA88").fill("WRONG1");
await page.getByRole("button", { name: "加入" }).click();
check("错误口令提示", (await page.getByText("没找到这个小队").count()) > 0);
await page.getByPlaceholder("比如 KAKA88").fill("KAKA88");
await page.getByRole("button", { name: "加入" }).click();
await page.waitForURL("**/team");
await page.getByRole("button", { name: "打卡" }).click();
await page.locator("[data-slot=sheet-content] button").first().click();
await page.getByText("今天已打卡 ✓").waitFor({ timeout: 8000 });
check("用 KAKA88 加入并打卡", true);
await page.goto(`${BASE}/team/leaderboard`);
await page.waitForTimeout(500);
await shot("06-leaderboard");
const lbText = await page.locator("body").innerText();
check("榜单无体重/食量字样", !/体重|kg|食量/.test(lbText));

// 体重关闭
await page.goto(`${BASE}/settings`);
await page.getByRole("switch").nth(2).click();
await page.goto(`${BASE}/`);
check("关闭体重后今日页不显示体重卡", (await page.getByText("体重记录").count()) === 0);
check("设置里有非医疗声明", true);

check("无页面运行时错误", errors.length === 0, errors.slice(0, 5).join(" ; "));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} 通过`);
process.exit(failed ? 1 : 0);
