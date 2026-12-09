#!/bin/bash
cd "$(dirname "$0")"
echo "🚀 EDUCONTROL serveri ishga tushirilmoqda..."
(sleep 2 && open "http://localhost:3000") &
node server.js
