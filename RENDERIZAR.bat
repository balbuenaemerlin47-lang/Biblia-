@echo off
rem Doble clic en Windows: renderiza «David y Goliat» y lo junta con la mezcla de audio en salidas\.
chcp 65001 >nul
cd /d "%~dp0"
for %%p in (node npx ffmpeg) do (where %%p >nul 2>nul || (echo Falta %%p. Instala Node.js y ffmpeg y vuelve a intentar. & pause & exit /b 1))
if not exist "public\david\mezcla.wav" (echo Falta public\david\mezcla.wav & pause & exit /b 1)
if not exist node_modules (echo Instalando dependencias, una sola vez... & call npm install || (echo Error en npm install & pause & exit /b 1))
if not exist out mkdir out
if not exist salidas mkdir salidas
for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set TS=%%t
echo Renderizando el video (puede tardar)...
call npx remotion render src/index.ts David "out\david_video_%TS%.mp4" --codec h264 --crf 16 --props "{\"mute\":true}" || (echo El render fallo. Mira el error arriba. & pause & exit /b 1)
ffmpeg -v error -y -i "out\david_video_%TS%.mp4" -i "public\david\mezcla.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "salidas\david_y_goliat_%TS%.mp4" || (echo No se pudo juntar el audio. & pause & exit /b 1)
echo.
echo Listo: %CD%\salidas\david_y_goliat_%TS%.mp4
pause
