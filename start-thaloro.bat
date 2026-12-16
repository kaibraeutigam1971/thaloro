@echo off

cd /d C:\Projekte\Thaloro\apps\web

start cmd /k npm run dev

timeout /t 5

start http://localhost:3000