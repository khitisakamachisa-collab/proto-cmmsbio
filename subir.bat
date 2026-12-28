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
echo [1/5] Verificando estado del repositorio...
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
echo [2/5] Agregando cambios al staging area...
git add .
echo.

REM Hacer commit con mensaje genérico
echo [3/5] Creando commit...
git commit -m "(v0.6.1) Limpieza, Roles y Gestión Documental"
echo.

REM Configurar upstream automatico para esta rama (solo la primera vez)
echo [4/5] Configurando rama remota (solo primera vez)...
git branch --set-upstream-to=origin/main main 2>nul
echo.

REM Push al repositorio remoto
echo [5/5] Subiendo cambios al repositorio remoto...
git push

REM Verificar si el push fue exitoso
if %errorlevel%==0 (
    color 0A
    echo.
    echo ============================================
    echo   ¡Commit y Push exitosos!
    echo ============================================
) else (
    color 0C
    echo.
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