"""
WebSocket (Socket.IO) Event Handlers
"""
from flask_socketio import emit, join_room, leave_room
from flask import request


def register_events(socketio):
    """Register Socket.IO event handlers"""

    @socketio.on('connect')
    def handle_connect():
        """Handle client connection"""
        print(f'Client connected: {request.sid}')
        emit('connected', {'message': 'Connected to attendance system', 'sid': request.sid})

    @socketio.on('disconnect')
    def handle_disconnect():
        """Handle client disconnection"""
        print(f'Client disconnected: {request.sid}')

    @socketio.on('join_room')
    def handle_join_room(data):
        """Join a specific room (e.g., class/section room)"""
        room = data.get('room')
        if room:
            join_room(room)
            print(f'Client {request.sid} joined room: {room}')
            emit('room_joined', {'room': room, 'message': f'Joined room {room}'}, room=request.sid)

    @socketio.on('leave_room')
    def handle_leave_room(data):
        """Leave a room"""
        room = data.get('room')
        if room:
            leave_room(room)
            print(f'Client {request.sid} left room: {room}')
            emit('room_left', {'room': room, 'message': f'Left room {room}'}, room=request.sid)

    @socketio.on('ping')
    def handle_ping():
        """Handle ping for connection testing"""
        emit('pong', {'message': 'pong'})

    # Custom events (to be called from backend services)
    def broadcast_attendance_marked(attendance_data, room=None):
        """Broadcast attendance marked event"""
        if room:
            socketio.emit('attendance_marked', attendance_data, room=room)
        else:
            socketio.emit('attendance_marked', attendance_data, broadcast=True)

    def broadcast_notification(notification_data, room=None):
        """Broadcast notification event"""
        if room:
            socketio.emit('notification_sent', notification_data, room=room)
        else:
            socketio.emit('notification_sent', notification_data, broadcast=True)

    def broadcast_recognition_status(status_data, room=None):
        """Broadcast recognition status update"""
        if room:
            socketio.emit('recognition_status', status_data, room=room)
        else:
            socketio.emit('recognition_status', status_data, broadcast=True)

    # Store broadcast functions for access from other modules
    socketio.broadcast_attendance = broadcast_attendance_marked
    socketio.broadcast_notification = broadcast_notification
    socketio.broadcast_recognition_status = broadcast_recognition_status

    return socketio
