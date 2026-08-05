"""
Attendance Routes
"""
from flask import Blueprint, request, jsonify
from ..models import db, AttendanceLog, Student, Subject
from .auth import token_required

bp = Blueprint('attendance', __name__)


@bp.route('', methods=['GET'])
@token_required
def get_attendance(current_user):
    """Get attendance records with filters"""
    try:
        # Get query parameters
        student_id = request.args.get('student_id')
        subject_id = request.args.get('subject_id')
        date_from = request.args.get('date_from')
        date_to = request.args.get('date_to')
        status = request.args.get('status')

        # Build query
        query = AttendanceLog.query

        if student_id:
            query = query.filter_by(student_id=int(student_id))

        if subject_id:
            query = query.filter_by(subject_id=int(subject_id))

        if status:
            query = query.filter_by(status=status)

        # TODO: Add date range filtering

        attendance = query.order_by(AttendanceLog.date.desc()).limit(100).all()

        return jsonify({
            'attendance': [record.to_dict(include_student=True, include_subject=True) for record in attendance],
            'count': len(attendance)
        }), 200

    except Exception as e:
        return jsonify({'message': f'Failed to fetch attendance: {str(e)}'}), 500


@bp.route('/mark', methods=['POST'])
@token_required
def mark_attendance(current_user):
    """Mark attendance (manual or automatic)"""
    try:
        if current_user.role != 'teacher':
            return jsonify({'message': 'Only teachers can mark attendance'}), 403

        data = request.get_json()

        # Validate required fields
        required_fields = ['student_id', 'subject_id', 'status']
        for field in required_fields:
            if field not in data:
                return jsonify({'message': f'{field} is required'}), 400

        # Check for duplicate
        if AttendanceLog.check_duplicate(data['student_id'], data['subject_id']):
            return jsonify({'message': 'Attendance already marked for today'}), 409

        # Create attendance record
        attendance = AttendanceLog(
            student_id=data['student_id'],
            subject_id=data['subject_id'],
            status=data['status'],
            marked_by=data.get('marked_by', 'manual'),
            confidence_score=data.get('confidence_score'),
            entry_time=data.get('entry_time'),
            exit_time=data.get('exit_time'),
            notes=data.get('notes')
        )

        db.session.add(attendance)
        db.session.commit()

        return jsonify({
            'message': 'Attendance marked successfully',
            'attendance': attendance.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to mark attendance: {str(e)}'}), 500


@bp.route('/<int:attendance_id>', methods=['PUT'])
@token_required
def update_attendance(current_user, attendance_id):
    """Update attendance record (teachers only)"""
    try:
        if current_user.role != 'teacher':
            return jsonify({'message': 'Only teachers can update attendance'}), 403

        attendance = AttendanceLog.query.get(attendance_id)

        if not attendance:
            return jsonify({'message': 'Attendance record not found'}), 404

        data = request.get_json()

        # Update fields
        if 'status' in data:
            attendance.status = data['status']
        if 'entry_time' in data:
            attendance.entry_time = data['entry_time']
        if 'exit_time' in data:
            attendance.exit_time = data['exit_time']
        if 'notes' in data:
            attendance.notes = data['notes']

        attendance.marked_by = 'manual'  # Mark as manually edited

        db.session.commit()

        return jsonify({
            'message': 'Attendance updated successfully',
            'attendance': attendance.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update attendance: {str(e)}'}), 500


@bp.route('/stats', methods=['GET'])
@token_required
def get_statistics(current_user):
    """Get attendance statistics"""
    try:
        student_id = request.args.get('student_id')
        subject_id = request.args.get('subject_id')

        if not student_id:
            return jsonify({'message': 'student_id is required'}), 400

        student = Student.query.get(int(student_id))

        if not student:
            return jsonify({'message': 'Student not found'}), 404

        stats = student.get_attendance_stats(subject_id=int(subject_id) if subject_id else None)

        return jsonify(stats), 200

    except Exception as e:
        return jsonify({'message': f'Failed to get statistics: {str(e)}'}), 500


@bp.route('/export', methods=['GET'])
@token_required
def export_attendance(current_user):
    """Export attendance data (CSV format)"""
    try:
        if current_user.role != 'teacher':
            return jsonify({'message': 'Only teachers can export attendance'}), 403

        # Get query parameters
        student_id = request.args.get('student_id')
        subject_id = request.args.get('subject_id')
        date = request.args.get('date')
        date_from = request.args.get('date_from')
        date_to = request.args.get('date_to')
        section = request.args.get('section')

        # Build query with joins
        query = db.session.query(AttendanceLog, Student, Subject).join(
            Student, AttendanceLog.student_id == Student.id
        ).join(
            Subject, AttendanceLog.subject_id == Subject.id
        )

        # Apply filters
        if student_id:
            query = query.filter(AttendanceLog.student_id == int(student_id))

        if subject_id:
            query = query.filter(AttendanceLog.subject_id == int(subject_id))

        if date:
            query = query.filter(AttendanceLog.date == date)

        if date_from:
            query = query.filter(AttendanceLog.date >= date_from)

        if date_to:
            query = query.filter(AttendanceLog.date <= date_to)

        if section:
            query = query.filter(Student.section == section)

        # Execute query
        results = query.order_by(AttendanceLog.date.desc(), Student.roll_number).all()

        # Generate CSV
        import io
        import csv
        from flask import Response

        si = io.StringIO()
        writer = csv.writer(si)

        # Write header
        writer.writerow([
            'Date',
            'Time',
            'Student Name',
            'Roll Number',
            'Registration Number',
            'Department',
            'Section',
            'Subject',
            'Subject Code',
            'Status',
            'Marked By',
            'Confidence Score',
            'Entry Time',
            'Exit Time',
            'Notes'
        ])

        # Write data
        for attendance, student, subject in results:
            writer.writerow([
                str(attendance.date),
                str(attendance.time) if attendance.time else '',
                student.name,
                student.roll_number,
                student.reg_number,
                student.department or '',
                student.section or '',
                subject.name,
                subject.code,
                attendance.status,
                attendance.marked_by,
                f"{attendance.confidence_score:.2f}" if attendance.confidence_score else '',
                attendance.entry_time or '',
                attendance.exit_time or '',
                attendance.notes or ''
            ])

        # Create response
        output = si.getvalue()
        si.close()

        response = Response(output, mimetype='text/csv')
        response.headers['Content-Disposition'] = f'attachment; filename=attendance_export_{date or "all"}.csv'

        return response

    except Exception as e:
        return jsonify({'message': f'Failed to export attendance: {str(e)}'}), 500
