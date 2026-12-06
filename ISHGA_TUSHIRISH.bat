@echo off
cd /d "%~dp0"
echo Shirinlik Dunyosi serveri ishga tushmoqda...
echo Brauzerda oching: http://localhost:3001
echo To'xtatish uchun Ctrl+C bosing yoki oynani yoping.
echo.
node server/index.js
pause
