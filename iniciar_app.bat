@echo off
title Sistema de Nutrición
cd /d "c:\xampp2\htdocs\Protecto nuticionista"
echo Iniciando Sistema de Nutrición...
echo.

REM Iniciar el servidor en segundo plano
start /B serve -s build -l 3000

REM Esperar un momento para que el servidor inicie
timeout /t 3 /nobreak >nul

REM Abrir el navegador automáticamente
start http://localhost:3000

echo Sistema de Nutrición iniciado y abierto en el navegador.
echo Presiona Ctrl+C para detener el servidor.
echo.
pause
