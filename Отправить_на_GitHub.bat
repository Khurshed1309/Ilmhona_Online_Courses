@echo off
chcp 65001 >nul
echo ========================================================
echo   Отправка проекта Ilmhona в GitHub
echo ========================================================
echo.
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\cmd;%PATH%"
git push -u origin main
echo.
if %errorlevel% equ 0 (
    echo ========================================================
    echo   [УСПЕХ] Проект успешно отправлен на GitHub!
    echo ========================================================
) else (
    echo ========================================================
    echo   [ОШИБКА] Повторите попытку или проверьте авторизацию.
    echo ========================================================
)
pause
