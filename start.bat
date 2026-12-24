@echo off
setlocal
title PharmaCo
cd /d "%~dp0"
set "NG_CLI_ANALYTICS=false"
set "SITE=http://localhost:4200"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this file again.
  goto fail
)
if not exist "backend\.env" (
  echo backend\.env is missing. Copy backend\.env.example to backend\.env and fill it in.
  goto fail
)

if not exist "backend\node_modules" (
  echo Installing the API packages. This happens once.
  call npm --prefix backend install
  if errorlevel 1 goto fail
)
if not exist "frontend\node_modules" (
  echo Installing the site packages. This happens once.
  call npm --prefix frontend install
  if errorlevel 1 goto fail
)

rem A part that is already running is left alone.
curl -s -f -m 10 -o nul http://localhost:3000/api/products
if errorlevel 1 start "PharmaCo API" /min /d "%~dp0backend" cmd /k npm run dev
curl -s -f -m 10 -o nul %SITE%
if errorlevel 1 start "PharmaCo site" /min /d "%~dp0frontend" cmd /k npm start

echo Starting PharmaCo. The first time takes about a minute.
set /a tries=0
:wait
curl -s -f -m 10 -o nul %SITE%/api/products
if not errorlevel 1 goto ready
set /a tries+=1
if %tries% geq 60 (
  echo It did not start. Look for the error in the "PharmaCo API" and "PharmaCo site" windows.
  goto fail
)
ping -n 3 127.0.0.1 >nul
goto wait

:ready
start "" %SITE%
echo.
echo PharmaCo is running at %SITE%
echo To stop it, close the "PharmaCo API" and "PharmaCo site" windows.
ping -n 9 127.0.0.1 >nul
exit /b 0

:fail
echo.
pause
exit /b 1
