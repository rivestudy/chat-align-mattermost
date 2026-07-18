@echo off
echo Building React webapp bundle...
cd webapp
call npm.cmd run build
if %ERRORLEVEL% neq 0 (
    echo npm run build failed.
    exit /b %ERRORLEVEL%
)
cd ..

echo Creating plugin package...
if not exist dist\com.rivestudy.chat-setting mkdir dist\com.rivestudy.chat-setting
copy plugin.json dist\com.rivestudy.chat-setting\
if not exist dist\com.rivestudy.chat-setting\webapp\dist mkdir dist\com.rivestudy.chat-setting\webapp\dist
copy webapp\dist\main.js dist\com.rivestudy.chat-setting\webapp\dist\

cd dist
tar -czf com.rivestudy.chat-setting.tar.gz com.rivestudy.chat-setting
cd ..
echo Plugin packaged successfully: dist/com.rivestudy.chat-setting.tar.gz
