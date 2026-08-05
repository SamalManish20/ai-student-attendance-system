#!/bin/bash
# Start script for Student Attendance System

echo "=========================================="
echo "  Starting Attendance System"
echo "=========================================="

# Check PostgreSQL
echo "Checking PostgreSQL..."
if ! brew services list | grep -q "postgresql@15.*started"; then
    echo "Starting PostgreSQL..."
    brew services start postgresql@15
    sleep 2
fi
echo "✓ PostgreSQL is running"

# Start backend in new terminal
echo ""
echo "Starting backend in new terminal..."
osascript -e 'tell application "Terminal" to do script "cd '$(pwd)'/backend && source venv/bin/activate && export PATH=\"/opt/homebrew/opt/postgresql@15/bin:\$PATH\" && python run.py"'

# Wait a bit for backend to start
sleep 3

# Start frontend in new terminal
echo "Starting frontend in new terminal..."
osascript -e 'tell application "Terminal" to do script "cd '$(pwd)'/frontend && npm run dev"'

echo ""
echo "=========================================="
echo "  System Started!"
echo "=========================================="
echo ""
echo "Access URLs:"
echo "  Admin Panel:    http://localhost:5173"
echo "  Kiosk Mode:     http://localhost:5173/kiosk"
echo ""
echo "Credentials:"
echo "  Admin:          admin1 / admin123"
echo "  Teacher:        teacher1 / password123"
echo "  Student:        cs2024001 / student123"
echo ""
echo "To stop: Run ./stop.sh"
echo "=========================================="
