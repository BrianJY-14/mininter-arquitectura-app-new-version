@echo off
cd /d "%~dp0\.."
"C:\Users\BRIANJ~1\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin\pnpm.cmd" start --hostname 127.0.0.1 --port 3000 >> ".codex-next-public.log" 2>&1
