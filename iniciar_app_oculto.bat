@echo off
cd /d "c:\xampp2\htdocs\Protecto nuticionista"

REM Iniciar servidor en segundo plano (completamente oculto)
start /MIN /B cmd /c "serve -s build -l 3000 >nul 2>&1"

REM Esperar a que el servidor esté listo
timeout /t 3 /nobreak >nul

REM Abrir navegador
start http://localhost:3000

REM Salir inmediatamente sin mostrar ventana
exit
