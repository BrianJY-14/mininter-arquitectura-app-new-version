@echo off
cd /d "D:\mininter-arquitectura-app-main\mininter-arquitectura-app-main"
call ".\node_modules\.bin\next.cmd" start --hostname 127.0.0.1 --port 3000 >> ".codex-next-public.log" 2>&1
