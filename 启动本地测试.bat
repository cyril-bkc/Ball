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

set "PORT="
for /f "usebackq delims=" %%P in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$ports=5173..5182; foreach($port in $ports){ if(-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)){ Write-Output $port; break }}"`) do if not defined PORT set "PORT=%%P"
if not defined PORT (
  echo [ERROR] No available local port found in 5173-5182.
  pause
  exit /b 1
)

echo Starting local development server: http://127.0.0.1:%PORT%/
if /i "%NODE_EXE%"=="node" (
  start "Ball Story Dev Server" cmd /k ""%~dp0node_modules\.bin\vite.cmd" --host 127.0.0.1 --port %PORT%"
) else (
  start "Ball Story Dev Server" cmd /k ""%NODE_EXE%" "%~dp0node_modules\vite\bin\vite.js" --host 127.0.0.1 --port %PORT%"
)

set /a WAIT_COUNT=0
:wait_for_server
timeout /t 1 /nobreak >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $response=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:%PORT%/' -TimeoutSec 1; if($response.StatusCode -eq 200){ exit 0 } } catch {} exit 1"
if not errorlevel 1 goto open_browser
set /a WAIT_COUNT+=1
if %WAIT_COUNT% GEQ 10 goto server_error
goto wait_for_server

:open_browser
start "" "http://127.0.0.1:%PORT%/"
exit /b 0

:server_error
echo [ERROR] The local server did not become ready.
echo Check the server window for details.
pause
exit /b 1
