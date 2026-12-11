@echo off
chcp 65001 >nul
title Запуск игры
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Node.js не найден. Установите его с https://nodejs.org и запустите скрипт снова.
  start https://nodejs.org/
  pause
  exit /b 1
)

if not exist package.json (
  echo [ОШИБКА] package.json не найден. Положите этот файл в папку с игрой.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Первый запуск: устанавливаю зависимости...
  call npm install
  if errorlevel 1 (
    echo [ОШИБКА] npm install завершился с ошибкой.
    pause
    exit /b 1
  )
)

echo Запускаю игру... Окно не закрывайте, пока играете.
call npx vite --open
pause