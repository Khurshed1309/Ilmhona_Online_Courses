@echo off
chcp 65001 >nul
echo ========================================================
echo   Синхронизация проекта Ilmhona с GitHub
echo ========================================================
echo.
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\cmd;%PATH%"

git add .
git diff-index --quiet HEAD || git commit -m "update: Sync changes"
git push origin main
echo.
if %errorlevel% equ 0 (
    echo ========================================================
    echo   [УСПЕХ] Все изменения успешно отправлены на GitHub!
    echo ========================================================
) else (
    echo ========================================================
    echo   [ОШИБКА] Проверьте подключение к интернету или ошибки.
    echo ========================================================
)
pause
