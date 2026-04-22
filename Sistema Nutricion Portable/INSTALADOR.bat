@echo off
title Instalador Sistema de Nutrición
cd /d "%~dp0"

echo ╔══════════════════════════════════════════════════════════════╗
echo ║           INSTALADOR SISTEMA DE NUTRICIÓN PORTABLE            ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

REM Verificar si Node.js está instalado
echo [1/4] Verificando Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js no está instalado
    echo.
    echo Por favor, instala Node.js desde: https://nodejs.org
    echo Descarga la versión LTS y reinicia el PC
    echo.
    pause
    exit /b 1
) else (
    echo ✅ Node.js está instalado
)

REM Verificar si serve está instalado
echo.
echo [2/4] Verificando serve...
serve --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Serve no está instalado, instalando...
    npm install -g serve
    if %errorlevel% neq 0 (
        echo ❌ Error al instalar serve
        pause
        exit /b 1
    )
    echo ✅ Serve instalado correctamente
) else (
    echo ✅ Serve está instalado
)

REM Crear acceso directo
echo.
echo [3/4] Creando acceso directo...
cscript //nologo crear_acceso_directo.vbs

REM Finalizar
echo.
echo [4/4] ¡Instalación completada!
echo.
echo ✅ Acceso directo creado en el escritorio
echo ✅ Sistema listo para usar
echo.
echo Para usar la aplicación:
echo 1. Ve al escritorio
echo 2. Doble clic en "Sistema de Nutrición"
echo 3. El navegador se abrirá automáticamente
echo.
pause
