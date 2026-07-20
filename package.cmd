@echo off
echo Building React webapp bundle...
cd webapp
call npm.cmd run build
if %ERRORLEVEL% neq 0 (
    echo npm run build failed.
    exit /b %ERRORLEVEL%
)
cd ..

echo Building Go server executables...
cd server
if not exist dist mkdir dist
set GOOS=linux
set GOARCH=amd64
go build -o dist/plugin-linux-amd64 .
if %ERRORLEVEL% neq 0 (
    echo Go linux build failed.
    exit /b %ERRORLEVEL%
)

set GOOS=darwin
set GOARCH=amd64
go build -o dist/plugin-darwin-amd64 .
if %ERRORLEVEL% neq 0 (
    echo Go darwin build failed.
    exit /b %ERRORLEVEL%
)

set GOOS=windows
set GOARCH=amd64
go build -o dist/plugin-windows-amd64.exe .
if %ERRORLEVEL% neq 0 (
    echo Go windows build failed.
    exit /b %ERRORLEVEL%
)
cd ..

echo Creating plugin package...
if not exist dist\com.rivestudy.chat-setting mkdir dist\com.rivestudy.chat-setting
copy plugin.json dist\com.rivestudy.chat-setting\

if not exist dist\com.rivestudy.chat-setting\server\dist mkdir dist\com.rivestudy.chat-setting\server\dist
copy server\dist\plugin-linux-amd64 dist\com.rivestudy.chat-setting\server\dist\
copy server\dist\plugin-darwin-amd64 dist\com.rivestudy.chat-setting\server\dist\
copy server\dist\plugin-windows-amd64.exe dist\com.rivestudy.chat-setting\server\dist\

if not exist dist\com.rivestudy.chat-setting\webapp\dist mkdir dist\com.rivestudy.chat-setting\webapp\dist
copy webapp\dist\main.js dist\com.rivestudy.chat-setting\webapp\dist\

cd dist
tar -czf com.rivestudy.chat-setting.tar.gz com.rivestudy.chat-setting
cd ..
echo Plugin packaged successfully: dist/com.rivestudy.chat-setting.tar.gz
