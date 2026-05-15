/**
 * 一次性将演示用虚构人名替换为统一真实风格姓名，并统一脱敏手机号段。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const FILES = [
  path.join(ROOT, "src", "App.vue"),
  path.join(ROOT, "src", "layouts", "MainShell.vue"),
  path.join(ROOT, "src", "views", "pages", "user-management", "UserManagementPage.vue"),
  path.join(ROOT, "src", "views", "pages", "data-service", "DataServiceShareSecurityPage.vue"),
];

/** 顺序：先长后短，避免子串误伤 */
const NAME_PAIRS = [
  ["郑十一", "郑国强"],
  ["钱七", "钱文军"],
  ["钱一", "钱林志"],
  ["孙八", "孙国栋"],
  ["周九", "周明华"],
  ["吴十", "吴海燕"],
  ["吴九", "吴俊峰"],
  ["周八", "周志远"],
  ["孙七", "孙立新"],
  ["郑十", "郑晓波"],
  ["张三", "周建明"],
  ["李四", "刘晓红"],
  ["王五", "韩志勇"],
  ["赵六", "吴秀兰"],
  ["王芳", "王海霞"],
  ["赵强", "赵宏伟"],
  ["钱伟", "钱立新"],
  ["孙丽", "孙雅静"],
  ["周杰", "周子健"],
  ["王强", "王凯"],
  ["李某", "周建明"],
  ["王某", "刘晓红"],
  ["赵某", "赵宏伟"],
];

const PHONE_PAIRS = [
  ["138****8888", "138****5620"],
  ["139****9999", "139****5621"],
  ["137****7777", "137****5622"],
  ["136****6666", "136****5623"],
  ["139****8888", "138****5620"],
  ["138****6620", "139****5621"],
  ["137****9012", "135****5624"],
  ["136****3344", "138****5625"],
  ["139****5678", "138****5620"],
  ["138****6210", "138****5620"],
];

function apply(s) {
  let out = s;
  for (const [a, b] of NAME_PAIRS) {
    out = out.split(a).join(b);
  }
  for (const [a, b] of PHONE_PAIRS) {
    out = out.split(a).join(b);
  }
  return out;
}

for (const file of FILES) {
  if (!fs.existsSync(file)) continue;
  const before = fs.readFileSync(file, "utf8");
  const after = apply(before);
  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    console.log("updated:", path.relative(ROOT, file));
  }
}
