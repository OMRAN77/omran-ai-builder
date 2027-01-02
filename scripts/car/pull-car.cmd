@echo off
rem pull-car.cmd - copies every readable file from the car to this PC.
rem READ ONLY: it only lists and copies. Nothing is changed, installed or deleted in the car.
rem Safe to run again: it continues and copies only what is missing.
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title pull-car
if not defined ADB set "ADB=C:\car\platform-tools\adb.exe"
if not defined OUT set "OUT=C:\car\files"
set "LOST="
set "DEV="
if not exist "%ADB%" echo adb not found: %ADB%& goto :fail
if not exist "%OUT%\info" mkdir "%OUT%\info"
set "I=%OUT%\info"

rem ---------- 1. connection ----------
call :finddev
if defined DEV goto :connected
echo Car is not connected.
echo On the car screen: Developer options - Wireless debugging - Pair device with pairing code
echo.
set "PAIR="
set "CODE="
set "CONN="
set /p "PAIR=Pairing IP:port (Enter = already paired): "
if not defined PAIR goto :connect
set /p "CODE=Pairing code (6 digits): "
"%ADB%" pair %PAIR% %CODE%
:connect
set /p "CONN=IP:port from the main Wireless debugging page: "
if defined CONN "%ADB%" connect %CONN%
call :finddev
if not defined DEV echo Still not connected. Check both are on the same Wi-Fi, then run again.& goto :fail

:connected
"%ADB%" -s "%DEV%" shell -n "getprop" >"%I%\properties.txt" 2>&1
echo Connected: %DEV%
set "ANS="
"%ADB%" -s "%DEV%" shell -n "getprop | grep -iqE 'byd|dilink|fangchengbao|denza' && echo yes || echo no" >"%I%\isbyd.txt" 2>nul
for /f "usebackq" %%y in ("%I%\isbyd.txt") do if "%%y"=="yes" goto :isbyd
set /p "ANS=This does not look like a BYD. Copy anyway? (y/n): "
if /i not "%ANS%"=="y" goto :fail
:isbyd

rem ---------- 2. information ----------
echo 1/4 Car information...
"%ADB%" -s "%DEV%" shell -n "pm list packages -f -U --show-versioncode" >"%I%\packages.txt" 2>&1
"%ADB%" -s "%DEV%" shell -n "pm list packages -d" >"%I%\disabled-packages.txt" 2>&1
"%ADB%" -s "%DEV%" shell -n "pm list features" >"%I%\features.txt" 2>&1
"%ADB%" -s "%DEV%" shell -n "service list" >"%I%\services.txt" 2>&1
"%ADB%" -s "%DEV%" shell -n "df -h; mount" >"%I%\storage.txt" 2>&1
"%ADB%" -s "%DEV%" shell -n "for t in system secure global; do echo == $t; settings list $t; done" >"%I%\settings.txt" 2>&1

rem ---------- 3. what is in the car ----------
echo 2/4 Listing files in the car (a few minutes)...
"%ADB%" -s "%DEV%" shell -n "find / -maxdepth 1 -mindepth 1 -type d 2>/dev/null | grep -vE '^/(proc|sys|dev|config|acct|debug_ramdisk|data|data_mirror|storage|mnt|apex|linkerconfig|postinstall|metadata|second_stage_resources)$'" >"%I%\roots.txt"
set "ROOTS=/storage/emulated/0"
for /f "usebackq delims=" %%r in ("%I%\roots.txt") do call :addroot "%%r"
"%ADB%" -s "%DEV%" shell -n "ls /storage | grep -vE '^(emulated|self)$'" >"%I%\cards.txt"
for /f "usebackq delims=" %%r in ("%I%\cards.txt") do call :askcard "%%r"

rem one line per file, already sorted A-Z by name:  name|size|path
"%ADB%" -s "%DEV%" shell -n "{ find %ROOTS% -type f -exec stat -c '%%s|%%n' {} + 2>/dev/null; for p in $(pm list packages | cut -d: -f2); do for f in $(pm path $p | cut -d: -f2 | grep '^/data/'); do stat -c '%%s|%%n' $f 2>/dev/null; done; done; } | sed -E 's#^(.*/)([^/]*)$#\2|\1\2#' | sort -f" >"%I%\files.txt"
"%ADB%" -s "%DEV%" shell -n "for p in $(pm list packages | cut -d: -f2 | sort); do for f in $(pm path $p | cut -d: -f2); do echo $p'|'$f; done; done" >"%I%\apps.txt"
"%ADB%" -s "%DEV%" shell -n "find %ROOTS% -maxdepth 1 -mindepth 1 -type d 2>/dev/null" >"%I%\folders.txt"
set "TOTAL=0"
for /f "usebackq eol=| delims=" %%c in ("%I%\files.txt") do set /a TOTAL+=1
if "%TOTAL%"=="0" echo The car returned no files. Run again.& goto :fail
set "FREE=?"
for /f "tokens=3" %%c in ('dir /-c "%OUT%"') do set "FREE=%%c"
echo    Files in the car: %TOTAL%
"%ADB%" -s "%DEV%" shell -n "echo '   Size in the car:' $(du -shc %ROOTS% 2>/dev/null | tail -n 1 | cut -f1)"
echo    Free on this drive: %FREE:~0,-9% GB
echo If the free space is less than the size, close this window. Otherwise:
pause

rem ---------- 4. copy ----------
echo 3/4 Copying folders...
if not exist "%I%\done" mkdir "%I%\done"
for /f "usebackq delims=" %%d in ("%I%\folders.txt") do (set "p=%%d"& call :folder)
if defined LOST goto :lost
echo    Checking every file...
set "N=0"
set "BAD=0"
type nul >"%OUT%\not copied.txt"
rem first three bytes tell Excel the file is UTF-8
"%ADB%" -s "%DEV%" shell -n "printf '\357\273\277Name,Size,Copied,CarPath\n'" >"%OUT%\index A-Z.csv"
for /f "usebackq eol=| tokens=1,2* delims=|" %%a in ("%I%\files.txt") do (set "name=%%a"& set "s=%%b"& set "p=%%c"& call :one)
if defined LOST goto :lost

rem ---------- 5. A-Z ----------
echo 4/4 Sorting apps A-Z...
for /f "usebackq tokens=1* delims=|" %%a in ("%I%\apps.txt") do (set "k=%%a"& set "p=%%b"& call :app)
set /a GOOD=TOTAL-BAD
echo.
echo Done. Copied %GOOD% of %TOTAL% files. Not copied: %BAD%
echo Folder: %OUT%
title pull-car - done
if not defined NOOPEN start "" explorer.exe "%OUT%"
pause
exit /b 0

:lost
echo.
echo Connection lost. Connect the car again and run this file again - it continues from here.
:fail
pause
exit /b 1

rem ---------- helpers ----------
:finddev
set "DEV="
for /f "skip=1 tokens=1* delims=	" %%a in ('%ADB% devices 2^>nul') do if "%%b"=="device" if not defined DEV set "DEV=%%a"
goto :eof

:addroot
set "ROOTS=%ROOTS% %~1"
goto :eof

:askcard
set "ANS="
set /p "ANS=USB/SD card %~1 is in the car. Copy it too? (y/n): "
if /i "%ANS%"=="y" set "ROOTS=%ROOTS% /storage/%~1"
goto :eof

:topath
rem characters Windows refuses in names become _
set "t=%p:/=\%"
set "t=%t::=_%"
set "t=%t:?=_%"
set "t=%t:<=_%"
set "t=%t:>=_%"
set "mark=%I%\done\%t:\=_%"
set "t=%OUT%\car%t%"
goto :eof

:checklink
set "LOST=1"
"%ADB%" -s "%DEV%" get-state >"%I%\state.txt" 2>nul
for /f "usebackq" %%y in ("%I%\state.txt") do if "%%y"=="device" set "LOST="
goto :eof

:folder
if defined LOST goto :eof
call :topath
if exist "%mark%" goto :eof
echo    "%p%"
for %%i in ("%t%") do if not exist "%%~dpi" mkdir "%%~dpi"
for %%i in ("%t%") do "%ADB%" -s "%DEV%" pull -a "%p%" "%%~dpi." >nul 2>&1
if errorlevel 1 call :checklink
if not defined LOST echo done>"%mark%"
goto :eof

:one
rem adb stops a folder at the first bad file, so whatever it left is copied here one by one
if defined LOST goto :eof
set /a N+=1
set /a M=N%%200
if "%M%"=="0" title pull-car %N% / %TOTAL%
call :topath
call :have
if defined HAVE goto :row
for %%i in ("%t%") do if not exist "%%~dpi" mkdir "%%~dpi"
"%ADB%" -s "%DEV%" pull -a "%p%" "%t%" >nul 2>&1
call :have
if defined HAVE goto :row
call :checklink
if defined LOST goto :eof
set /a BAD+=1
>>"%OUT%\not copied.txt" echo "%p%"
>>"%OUT%\index A-Z.csv" echo "%name%",%s%,NO,"%p%"
goto :eof
:row
>>"%OUT%\index A-Z.csv" echo "%name%",%s%,yes,"%p%"
goto :eof

:have
set "HAVE="
if exist "%t%" for %%i in ("%t%") do if "%%~zi"=="%s%" set "HAVE=1"
goto :eof

:app
call :topath
if not exist "%t%" goto :eof
if not exist "%OUT%\apps A-Z\%k%" mkdir "%OUT%\apps A-Z\%k%"
for %%i in ("%t%") do set "d=%OUT%\apps A-Z\%k%\%%~nxi"
if exist "%d%" goto :eof
rem a hard link shows the same file twice without using the space twice
mklink /H "%d%" "%t%" >nul 2>&1
if not exist "%d%" copy /y "%t%" "%d%" >nul
goto :eof
