"""
Flask Application Entry Point
"""
import os
from app import create_app, socketio

# Create Flask app
app = create_app()

if __name__ == '__main__':
    # Get port from environment or use default
    port = int(os.getenv('PORT', 5000))

    # Run with SocketIO
    print(f"🚀 Starting AI-Powered Attendance System on port {port}")
    print(f"📊 Dashboard: http://localhost:{port}")
    print(f"🔌 WebSocket: Enabled")
    print(f"📡 API: http://localhost:{port}/api")

    socketio.run(
        app,
        host='0.0.0.0',
        port=port,
        debug=app.config['DEBUG'],
        use_reloader=True,
        allow_unsafe_werkzeug=True  # For development only
    )
