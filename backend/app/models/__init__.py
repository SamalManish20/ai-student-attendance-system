"""
Database models for the attendance system
"""
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

# Import all models for easy access
from .user import User
from .student import Student
from .face_embedding import FaceEmbedding
from .attendance import AttendanceLog
from .subject import Subject
from .notification import Notification

__all__ = [
    'db',
    'User',
    'Student',
    'FaceEmbedding',
    'AttendanceLog',
    'Subject',
    'Notification'
]
