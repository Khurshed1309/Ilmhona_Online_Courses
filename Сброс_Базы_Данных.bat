@echo off
chcp 65001 >nul
title Сброс базы данных Ilmhona

echo =======================================================
echo   Сброс и наполнение базы данных Ilmhona (24 урока, 24 ДЗ)
echo =======================================================
echo.

set "PATH=%LOCALAPPDATA%\Programs\nodejs;C:\mingw64\bin;%PATH%"

echo Синхронизация схемы базы данных...
call npx prisma db push --skip-generate
echo.
echo Наполнение базы начальными курсами, уроками и студентами...
call node prisma/seed.js
echo.
echo [✓] База данных успешно сброшена и наполнена!
pause

