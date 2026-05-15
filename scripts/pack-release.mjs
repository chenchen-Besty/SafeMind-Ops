/**
 * 生产构建并输出 release/<名称>/ ，便于整夹压缩发给客户。
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT, "package.json"), "utf8"));
const version = pkg.version || "0.0.0";
const releaseName = `企业安全生产智能管理系统-客户版-v${version}`;
const outDir = path.join(PROJECT, "release", releaseName);

function rmrf(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const from = path.join(src, name);
    const to = path.join(dest, name);
    const st = fs.statSync(from);
    if (st.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

// eslint-disable-next-line no-console
console.log(">>> npm run build");
execSync("npm run build", { cwd: PROJECT, stdio: "inherit" });

const distSrc = path.join(PROJECT, "dist");
if (!fs.existsSync(path.join(distSrc, "index.html"))) {
  throw new Error("构建后未找到 dist/index.html，请检查构建是否成功。");
}

rmrf(outDir);
fs.mkdirSync(outDir, { recursive: true });
copyDir(distSrc, path.join(outDir, "dist"));

const serveSrc = path.join(PROJECT, "scripts", "serve-dist.mjs");
fs.copyFileSync(serveSrc, path.join(outDir, "serve-dist.mjs"));

const bat = `@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js。
  echo 请安装 LTS 版本：https://nodejs.org/zh-cn
  echo 安装后重新双击本脚本即可。
  pause
  exit /b 1
)
echo 即将在浏览器中打开系统（若未自动打开，请手动访问下面地址）…
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:4173/"
node serve-dist.mjs
pause
`;
fs.writeFileSync(path.join(outDir, "启动访问.bat"), bat.replace(/\n/g, "\r\n"), "utf8");

const sh = `#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "请先安装 Node.js LTS: https://nodejs.org"
  exit 1
fi
(sleep 2 && (open "http://127.0.0.1:4173/" 2>/dev/null || xdg-open "http://127.0.0.1:4173/" || true)) &
exec node serve-dist.mjs
`;
const shPath = path.join(outDir, "启动访问.sh");
fs.writeFileSync(shPath, sh.replace(/\n/g, "\n"), "utf8");
try {
  fs.chmodSync(shPath, 0o755);
} catch {
  /* Windows 打包机可能忽略 chmod */
}

const readme = `企业安全生产智能管理系统 — 客户离线运行包
版本: ${version}
生成时间: ${new Date().toLocaleString("zh-CN")}

一、环境要求
  - Windows / macOS / Linux 任选其一
  - 已安装 Node.js 18 或更高版本（LTS 即可）
    下载: https://nodejs.org/zh-cn

二、Windows 快速启动（推荐）
  1. 解压本文件夹到任意路径（路径中尽量不要含中文与空格）
  2. 双击「启动访问.bat」
  3. 浏览器访问 http://127.0.0.1:4173 即可使用（默认端口 4173）

  macOS / Linux 可执行:
    chmod +x 启动访问.sh && ./启动访问.sh

三、命令行启动（各系统通用）
  在本文件夹内打开终端，执行:
    node serve-dist.mjs
  然后浏览器打开: http://127.0.0.1:4173

  指定端口示例:
    set PORT=8080
    node serve-dist.mjs
  （macOS/Linux 使用: PORT=8080 node serve-dist.mjs）

四、局域网内给其他电脑访问
  服务默认监听 0.0.0.0，同一网段内其他设备可用「本机 IP:4173」访问（需防火墙放行端口）。

五、部署到正式 Web 服务器
  将 dist 目录内的全部文件上传到 Nginx、IIS、Tomcat 静态站点等根目录即可。
  本系统使用地址栏 # 路由，一般无需额外配置前端 History 回退规则。

六、默认体验账号
  若项目内已预置演示账号，请以内置说明为准（通常为 admin / 项目约定密码）。

如有问题请联系交付方技术支持。
`;
fs.writeFileSync(path.join(outDir, "README-客户部署.txt"), readme, "utf8");

// eslint-disable-next-line no-console
console.log(`\n>>> 打包完成: ${outDir}`);
// eslint-disable-next-line no-console
console.log(">>> 请将整个文件夹压缩为 zip 后发给客户。\n");
