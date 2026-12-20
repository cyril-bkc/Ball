@echo off
setlocal EnableExtensions
cd /d "%~dp0"

if not exist "node_modules\vite\bin\vite.js" (
  echo [ERROR] Dependencies not found. Run pnpm install first.
  pause
  exit /b 1
)

set "NODE_EXE="
where node >nul 2>&1
if not errorlevel 1 set "NODE_EXE=node"
if not defined NODE_EXE if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" set "NODE_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not defined NODE_EXE for /d %%D in ("%LOCALAPPDATA%\OpenAI\Codex\runtimes\cua_node\*") do if not defined NODE_EXE if exist "%%~fD\bin\node.exe" set "NODE_EXE=%%~fD\bin\node.exe"
if not defined NODE_EXE (
  echo [ERROR] Node.js not found. Install Node.js or add it to PATH.
  pause
  exit /b 1
)

echo Building production bundle...
if /i "%NODE_EXE%"=="node" (
  call "node_modules\.bin\vite.cmd" build
) else (
  "%NODE_EXE%" "%~dp0node_modules\vite\bin\vite.js" build
)
if errorlevel 1 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)

set "PORT="
for /f "usebackq delims=" %%P in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$ports=4173..4182; foreach($port in $ports){ if(-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)){ Write-Output $port; break }}"`) do if not defined PORT set "PORT=%%P"
if not defined PORT (
  echo [ERROR] No available preview port found in 4173-4182.
  pause
  exit /b 1
)

echo Starting production preview: http://127.0.0.1:%PORT%/
if /i "%NODE_EXE%"=="node" (
  start "Ball Story Preview Server" cmd /k ""%~dp0node_modules\.bin\vite.cmd" preview --host 127.0.0.1 --port %PORT%"
) else (
  start "Ball Story Preview Server" cmd /k ""%NODE_EXE%" "%~dp0node_modules\vite\bin\vite.js" preview --host 127.0.0.1 --port %PORT%"
)

set /a WAIT_COUNT=0
:wait_for_preview
timeout /t 1 /nobreak >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $response=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:%PORT%/' -TimeoutSec 1; if($response.StatusCode -eq 200){ exit 0 } } catch {} exit 1"
if not errorlevel 1 goto open_preview
set /a WAIT_COUNT+=1
if %WAIT_COUNT% GEQ 10 goto preview_error
goto wait_for_preview

:open_preview
start "" "http://127.0.0.1:%PORT%/"
exit /b 0

:preview_error
echo [ERROR] The preview server did not become ready.
echo Check the preview window for details.
pause
exit /b 1
