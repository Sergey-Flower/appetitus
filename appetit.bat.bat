@echo off
title ngrok - appetit
echo.
echo ============================================
echo   ngrok -^> appetit.test
echo   https://ether-doze-cameo.ngrok-free.dev
echo ============================================
echo.

ngrok http --url=ether-doze-cameo.ngrok-free.dev --host-header=rewrite 80

echo.
echo Tunnel closed. Press any key to exit.
pause >nul