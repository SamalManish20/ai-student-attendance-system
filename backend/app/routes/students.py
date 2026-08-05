"""
Students Routes
"""
from flask import Blueprint, request, jsonify, current_app
from ..models import db, User, Student
from .auth import token_required, admin_required
import bcrypt
import base64
import cv2
import numpy as np

bp = Blueprint('students', __name__)


@bp.route('', methods=['GET'])
@token_required
def get_students(current_user):
    """Get all students with optional filters"""
    try:
        # Get query parameters
        section = request.args.get('section')
        class_name = request.args.get('class')
        search = request.args.get('search')

        # Build query
        query = Student.query

        if section:
            query = query.filter_by(section=section)

        if class_name:
            query = query.filter_by(class_name=class_name)

        if search:
            # Search by name, roll number, or reg number
            query = query.join(User).filter(
                (User.name.ilike(f'%{search}%')) |
                (Student.roll_number.ilike(f'%{search}%')) |
                (Student.reg_number.ilike(f'%{search}%'))
            )

        students = query.all()

        return jsonify({
            'students': [student.to_dict() for student in students],
            'count': len(students)
        }), 200

    except Exception as e:
        return jsonify({'message': f'Failed to fetch students: {str(e)}'}), 500


@bp.route('/<int:student_id>', methods=['GET'])
@token_required
def get_student(current_user, student_id):
    """Get a specific student by ID"""
    try:
        student = Student.query.get(student_id)

        if not student:
            return jsonify({'message': 'Student not found'}), 404

        return jsonify(student.to_dict()), 200

    except Exception as e:
        return jsonify({'message': f'Failed to fetch student: {str(e)}'}), 500


@bp.route('/register', methods=['POST'])
@admin_required
def register_student(current_user):
    """Register a new student with face data (admin only)"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({'message': 'No data provided'}), 400

        # Required fields
        required_fields = ['name', 'email', 'roll_number', 'reg_number', 'department', 'college', 'section']
        for field in required_fields:
            if field not in data:
                return jsonify({'message': f'{field} is required'}), 400

        # Check if user already exists
        existing_user = User.query.filter_by(email=data['email']).first()
        if existing_user:
            return jsonify({'message': 'Email already registered'}), 409

        existing_student = Student.query.filter_by(roll_number=data['roll_number']).first()
        if existing_student:
            return jsonify({'message': 'Roll number already registered'}), 409

        # Generate username from roll number (lowercase)
        username = data['roll_number'].lower()

        # Check if username already exists
        existing_username = User.query.filter_by(username=username).first()
        if existing_username:
            return jsonify({'message': 'Username already exists'}), 409

        # Default password (should be changed on first login)
        default_password = data.get('password', 'student123')

        # Create user account
        user = User(
            username=username,
            password=default_password,
            role='student',
            name=data['name'],
            email=data['email']
        )

        db.session.add(user)
        db.session.flush()  # Get user ID

        # Create student record
        student = Student(
            user_id=user.id,
            roll_number=data['roll_number'],
            reg_number=data['reg_number'],
            department=data['department'],
            college=data['college'],
            section=data['section'],
            class_name=data.get('class_name', 'Final Year'),
            contact=data.get('contact')
        )

        db.session.add(student)
        db.session.flush()  # Get student ID

        # Process face images if provided
        face_images_saved = 0
        if 'face_images' in data and data['face_images']:
            from ..ml.face_detector import get_face_detector
            from ..ml.model_trainer import get_model_trainer

            detector = get_face_detector()
            trainer = get_model_trainer()

            face_images = []

            # Process each base64 image
            for idx, image_data in enumerate(data['face_images']):
                try:
                    # Remove data URL prefix if present
                    if ',' in image_data:
                        image_data = image_data.split(',')[1]

                    # Decode base64
                    image_bytes = base64.b64decode(image_data)
                    nparr = np.frombuffer(image_bytes, np.uint8)
                    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

                    if image is None:
                        continue

                    # Detect face
                    faces = detector.detect_faces(image)
                    if len(faces) != 1:
                        continue  # Skip images with 0 or multiple faces

                    # Extract face ROI
                    face_roi = detector.extract_face_roi(image, faces[0])

                    # Check quality
                    is_good, _ = detector.is_face_quality_good(face_roi)
                    if not is_good:
                        continue

                    face_images.append(face_roi)

                except Exception as e:
                    print(f"Error processing face image {idx}: {e}")
                    continue

            # Save face images
            if face_images:
                saved_count, saved_paths = trainer.save_face_images(student.id, face_images)
                face_images_saved = saved_count

                # Train/update model if we have enough images
                if saved_count >= 3:
                    try:
                        result = trainer.add_student_to_model(student.id, face_images)
                        print(f"Model updated for student {student.id}: {result}")
                    except Exception as e:
                        print(f"Warning: Failed to update model: {e}")

        db.session.commit()

        return jsonify({
            'message': 'Student registered successfully',
            'student': student.to_dict(),
            'username': username,
            'face_images_saved': face_images_saved,
            'note': 'Default password is student123. Please change it on first login.'
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Registration failed: {str(e)}'}), 500


@bp.route('/<int:student_id>', methods=['PUT'])
@admin_required
def update_student(current_user, student_id):
    """Update student information (admin only)"""
    try:

        student = Student.query.get(student_id)

        if not student:
            return jsonify({'message': 'Student not found'}), 404

        data = request.get_json()

        # Update allowed fields
        if 'contact' in data:
            student.contact = data['contact']
        if 'department' in data:
            student.department = data['department']
        if 'section' in data:
            student.section = data['section']

        db.session.commit()

        return jsonify({
            'message': 'Student updated successfully',
            'student': student.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update student: {str(e)}'}), 500


@bp.route('/<int:student_id>', methods=['DELETE'])
@admin_required
def delete_student(current_user, student_id):
    """Delete a student (admin only)"""
    try:

        student = Student.query.get(student_id)

        if not student:
            return jsonify({'message': 'Student not found'}), 404

        # Delete associated user
        user = student.user
        db.session.delete(student)
        if user:
            db.session.delete(user)

        db.session.commit()

        return jsonify({'message': 'Student deleted successfully'}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to delete student: {str(e)}'}), 500
