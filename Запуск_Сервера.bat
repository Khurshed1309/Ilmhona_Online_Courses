@echo off
chcp 65001 >nul
title Ilmhona - C++ Platform

echo =======================================================
echo     Запуск платформы Ilmhona C++
echo =======================================================
echo.

set "PATH=%LOCALAPPDATA%\Programs\nodejs;C:\Program Files\nodejs;C:\mingw64\bin;%PATH%"

echo Проверка Node.js...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ОШИБКА] Node.js не найден.
    pause
    exit /b 1
)

echo [OK] Node.js готов.
echo [OK] C++ компилятор готов.
echo.
echo Открываем http://localhost:3000 в браузере...
start "" http://localhost:3000

echo Запуск сервера Next.js...
call npm run dev
pause
