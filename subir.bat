@echo off
chcp 65001 >nul
title Commit y Push - CMMS-BioAI
color 0A

echo.
echo ============================================
echo   CMMS-BioAI - Commit y Push Automatico
echo ============================================
echo.

REM Verificar que estamos en un repositorio git
if not exist ".git" (
    color 0C
    echo [ERROR] No se encontro la carpeta .git
    echo Asegurate de ejecutar este script desde la raiz del repositorio.
    pause
    exit /b 1
)

REM Mostrar estado actual
echo [1/4] Verificando estado del repositorio...
git status --short
echo.

REM Verificar si hay cambios para commitear
git diff --quiet && git diff --cached --quiet
if %errorlevel%==0 (
    color 0E
    echo [AVISO] No hay cambios pendientes para commitear.
    echo Si acabas de hacer cambios, verifica que los archivos no esten en .gitignore
    pause
    exit /b 0
)

REM Agregar todos los cambios
echo [2/4] Agregando cambios al staging area...
git add .
echo.

REM Hacer commit con mensaje predefinido
echo [3/4] Creando commit...
git commit -m "Reorganización de documentación normativa - Estructura por categorías (ANEXOS, AGEMED, ASUSS, IEC, OMS) con READMEs descriptivos para IAs y colaboradores"
echo.

REM Push al repositorio remoto
echo [4/4] Subiendo cambios al repositorio remoto...
git push
echo.

if %errorlevel%==0 (
    color 0A
    echo ============================================
    echo   ¡Commit y Push exitosos!
    echo ============================================
) else (
    color 0C
    echo ============================================
    echo   [ERROR] El push fallo.
    echo   Posibles causas:
    echo   - No hay conexion a internet
    echo   - No tienes permisos de escritura
    echo   - Hay conflictos con cambios remotos
    echo ============================================
)

echo.
pause