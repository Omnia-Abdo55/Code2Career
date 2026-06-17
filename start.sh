#!/bin/bash

# Start backend server
echo "🚀 Starting backend on port 5000..."
cd backend && npm run dev &

# Wait for backend to start
sleep 2

# Start frontend server  
echo "🌐 Starting frontend on port 3000..."
cd frontend && python3 -m http.server 3000 &

echo ""
echo "✅ Servers started!"
echo "   Frontend: http://localhost:3000"
echo "   Backend: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user interrupt
wait
