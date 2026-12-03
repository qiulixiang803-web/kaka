#!/usr/bin/env node
// 红线文案检查：扫描 src/ 下 .ts/.tsx/.json，去掉注释后匹配禁用词
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
const WHITELIST = new Set(["src/lib/filters.ts", "src/data/safety.ts"]);
const RE =
  /热量|卡路里|大卡|千卡|kcal|[Cc]alorie|蛋白质|碳水|脂肪|膳食纤维|BMI|体脂|基础代谢|克数|克重|\d+\s*(g|克)(?![a-zA-Z])|减脂|增肌|低卡|超标|罪恶感|放纵/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|json)$/.test(name)) out.push(p);
  }
  return out;
}

// 去掉注释但保留换行，以便行号准确；不处理字符串里的 // （如 URL）
function stripComments(src) {
  let out = "";
  let i = 0;
  let inStr = null;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (inStr) {
      out += c;
      if (c === "\\") {
        out += n ?? "";
        i += 2;
        continue;
      }
      if (c === inStr) inStr = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      inStr = c;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") out += "\n";
        i++;
      }
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

let hits = 0;
for (const file of walk(SRC)) {
  const rel = relative(ROOT, file).split(sep).join("/");
  if (WHITELIST.has(rel)) continue;
  const lines = stripComments(readFileSync(file, "utf8")).split("\n");
  lines.forEach((line, idx) => {
    const m = line.match(RE);
    if (m) {
      hits++;
      console.log(`${rel}:${idx + 1}  命中「${m[0]}」  ${line.trim().slice(0, 100)}`);
    }
  });
}

if (hits > 0) {
  console.error(`\n红线检查失败：共 ${hits} 处命中。`);
  process.exit(1);
}
console.log("红线检查通过 ✓");
