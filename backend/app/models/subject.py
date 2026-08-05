"""
Subject model
"""
from datetime import datetime
from . import db


class Subject(db.Model):
    """Subject/Course model"""
    __tablename__ = 'subjects'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)  # e.g., "Mathematics"
    code = db.Column(db.String(20), unique=True, nullable=False, index=True)  # e.g., "MATH101"
    class_name = db.Column(db.String(50), nullable=False)  # e.g., "BSc CS Year 3"
    section = db.Column(db.String(10), nullable=False)  # e.g., "A", "B", "C", "D"
    description = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    attendance_logs = db.relationship('AttendanceLog', back_populates='subject', cascade='all, delete-orphan')

    def to_dict(self):
        """Convert to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'class': self.class_name,
            'section': self.section,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

    def __repr__(self):
        return f'<Subject {self.code} - {self.name}>'
