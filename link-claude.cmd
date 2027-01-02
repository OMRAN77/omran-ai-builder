@echo off
rem link-claude.cmd - official PowerShell 7 (Microsoft) + Claude Code (Anthropic), then opens the link window.
rem It deletes nothing except its own downloads and does not change Windows settings.
setlocal EnableExtensions DisableDelayedExpansion
title link-claude
set "V=7.7.1"
set "HASH=8f4c3878c8da9a5a599c23294fd585ab3c4269a4ec140cf18b7904cdca132a48"
set "P7=%ProgramFiles%\PowerShell\7"
set "Z=%TEMP%\pwsh-%V%.zip"
set "PATH=%P7%;%USERPROFILE%\.local\bin;%APPDATA%\npm;%PATH%"
echo 1/3 PowerShell 7
if exist "%P7%\pwsh.exe" goto :test7
if not exist "%P7%\" mkdir "%P7%" 2>nul
if not exist "%P7%\" echo Right-click cmd, choose "Run as administrator", then paste the command again.& goto :bad
echo     downloading 110 MB from Microsoft's GitHub...
curl -fL --retry 3 -# -o "%Z%" https://github.com/PowerShell/PowerShell/releases/download/v%V%/PowerShell-%V%-win-x64.zip
if errorlevel 1 echo Download failed. Check the internet.& goto :bad
certutil -hashfile "%Z%" SHA256 | findstr "%HASH%" >nul
if errorlevel 1 echo The downloaded file is damaged.& goto :bad
echo     unpacking...
tar -xf "%Z%" -C "%P7%"
del "%Z%"
:test7
"%P7%\pwsh.exe" -NoLogo -NoProfile -Command "exit 7"
if not "%errorlevel%"=="7" echo PowerShell 7 did not start.& goto :bad
echo     OK
echo 2/3 Claude Code
where claude >nul 2>nul
if not errorlevel 1 goto :haveclaude
echo     installing from claude.ai...
curl -fsSL -o "%TEMP%\claude-install.cmd" https://claude.ai/install.cmd
if errorlevel 1 echo Could not download Claude.& goto :bad
cmd /c "%TEMP%\claude-install.cmd"
where claude >nul 2>nul
if errorlevel 1 echo Claude was not installed.& goto :bad
:haveclaude
echo     OK
echo 3/3 Link window
if not exist C:\car\ mkdir C:\car
set "L=C:\car\claude-link.cmd"
>"%L%" echo @echo off
>>"%L%" echo title Claude link - keep this window open
>>"%L%" echo set "PATH=%%ProgramFiles%%\PowerShell\7;%%USERPROFILE%%\.local\bin;%%APPDATA%%\npm;%%PATH%%"
>>"%L%" echo cd /d C:\car
>>"%L%" echo call claude remote-control
>>"%L%" echo pause
if not defined NOLINK explorer "%L%"
echo.
echo RESULT: READY - a new window opened. Answer y if it asks, and keep it open.
echo Next time just double-click C:\car\claude-link.cmd
goto :end
:bad
echo.
echo RESULT: STOPPED - send a picture of this window.
:end
echo.
pause
