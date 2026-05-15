/**
 * 将源码中的演示日期时间规范到 2026 年 3、4 月（保留原日尽量不变，非法日则钳制）。
 * 仅处理匹配 YYYY-MM-DD 或 YYYY-MM-DD HH:mm(:ss)? 且年份为 2026 的字符串字面量。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const FILES = [
  path.join(ROOT, "src", "App.vue"),
  path.join(ROOT, "src", "layouts", "MainShell.vue"),
  path.join(ROOT, "src", "views", "pages", "data-service", "DataServiceStoragePage.vue"),
  path.join(ROOT, "src", "views", "pages", "data-service", "DataServiceShareSecurityPage.vue"),
];

/** 日期 + 可选时间：空格分隔 或 ISO 的 T 分隔 */
const RE =
  /(?<![0-9])2026-(\d{2})-(\d{2})(T\d{2}:\d{2}(?::\d{2})?| \d{2}:\d{2}(:\d{2})?)?(?![0-9])/g;

function clampDay(month, day) {
  const max = month === 4 ? 30 : 31;
  return Math.min(Math.max(day, 1), max);
}

function mapMonth(mo) {
  const m = parseInt(mo, 10);
  if (m === 3 || m === 4) return m;
  if (m < 3) return 3;
  return 4;
}

function replaceAllDates(str) {
  return str.replace(RE, (full, mo, day, tail = "") => {
    const month = mapMonth(mo);
    const d = clampDay(month, parseInt(day, 10));
    const MM = String(month).padStart(2, "0");
    const DD = String(d).padStart(2, "0");
    return `2026-${MM}-${DD}${tail || ""}`;
  });
}

for (const file of FILES) {
  if (!fs.existsSync(file)) continue;
  const before = fs.readFileSync(file, "utf8");
  const after = replaceAllDates(before);
  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    // eslint-disable-next-line no-console
    console.log("updated:", path.relative(ROOT, file));
  }
}
