@echo off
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
