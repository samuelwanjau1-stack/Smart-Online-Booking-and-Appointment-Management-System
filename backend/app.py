from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///booking.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'smart-booking-secret-key-2026'

db = SQLAlchemy(app)
jwt = JWTManager(app)

# ----------------- DATABASE MODELS & RELATIONSHIPS -----------------

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)  # Admin Access Flag
    appointments = db.relationship('Appointment', backref='user', lazy=True)

class Service(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)
    appointments = db.relationship('Appointment', backref='service', lazy=True)

class Appointment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    service_id = db.Column(db.Integer, db.ForeignKey('service.id'), nullable=False)
    appointment_date = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(50), default='Pending')

# ----------------- AUTHENTICATION ENDPOINTS -----------------

@app.route('/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    if User.query.filter_by(username=data['username']).first():
        return jsonify({"msg": "Username already taken"}), 400
        
    hashed_password = generate_password_hash(data['password'])
    # Automatically make the user 'admin' if their username is admin
    is_admin_user = True if data['username'].lower() == 'admin' else False
    
    new_user = User(username=data['username'], password_hash=hashed_password, is_admin=is_admin_user)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"msg": "Account created successfully"}), 201

@app.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(username=data['username']).first()
    
    if not user or not check_password_hash(user.password_hash, data['password']):
        return jsonify({"msg": "Invalid credentials"}), 401
        
    # Store user ID and admin status directly inside the identity token string
    token = create_access_token(identity=f"{user.id}:{1 if user.is_admin else 0}")
    return jsonify(access_token=token)

# ----------------- BOOKING SYSTEM CRUD API -----------------

@app.route('/api/services', methods=['GET', 'POST'])
def handle_services():
    if request.method == 'POST':
        data = request.get_json()
        new_svc = Service(name=data['name'], price=float(data['price']))
        db.session.add(new_svc)
        db.session.commit()
        return jsonify({"msg": "Service added successfully"}), 201
    return jsonify([{"id": s.id, "name": s.name, "price": s.price} for s in Service.query.all()])

@app.route('/api/appointments', methods=['POST', 'GET'])
@jwt_required()
def handle_appointments():
    identity_parts = get_jwt_identity().split(":")
    current_user_id = int(identity_parts[0])
    
    if request.method == 'POST':
        data = request.get_json()
        date_obj = datetime.strptime(data['date'], '%Y-%m-%dT%H:%M')
        
        new_appointment = Appointment(user_id=current_user_id, service_id=data['service_id'], appointment_date=date_obj)
        db.session.add(new_appointment)
        db.session.commit()
        return jsonify({"msg": "Appointment scheduled successfully!"}), 201
        
    user_bookings = Appointment.query.filter_by(user_id=current_user_id).all()
    return jsonify([{"id": b.id, "service": b.service.name, "date": b.appointment_date.strftime('%Y-%m-%d %H:%M'), "status": b.status} for b in user_bookings])

# GLOBAL ADMIN VIEW: Fetch every user's appointments across the company
@app.route('/api/admin/appointments', methods=['GET'])
@jwt_required()
def admin_get_all_appointments():
    identity_parts = get_jwt_identity().split(":")
    if identity_parts[1] != "1":
        return jsonify({"msg": "Admin unauthorized privileges required"}), 403
    
    all_bookings = Appointment.query.all()
    return jsonify([{"id": b.id, "user": b.user.username, "service": b.service.name, "date": b.appointment_date.strftime('%Y-%m-%d %H:%M'), "status": b.status} for b in all_bookings])

@app.route('/api/appointments/<int:id>', methods=['PUT', 'DELETE'])
@jwt_required()
def modify_appointment(id):
    identity_parts = get_jwt_identity().split(":")
    current_user_id = int(identity_parts[0])
    appointment = Appointment.query.get_or_404(id)
    
    if appointment.user_id != current_user_id and identity_parts[1] != "1":
        return jsonify({"msg": "Unauthorized action"}), 403
        
    if request.method == 'DELETE':
        db.session.delete(appointment)
        db.session.commit()
        return jsonify({"msg": "Appointment cancelled."})
        
    # UPDATE CRUD OPERATION: Reschedule date parameters dynamically
    data = request.get_json()
    if 'date' in data:
        appointment.appointment_date = datetime.strptime(data['date'], '%Y-%m-%dT%H:%M')
        db.session.commit()
        return jsonify({"msg": "Rescheduled successfully."})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        if not Service.query.first():
            db.session.add_all([
                Service(name="General Consultation", price=50.0), 
                Service(name="Full-Stack Code Review Execution", price=120.0),
                Service(name="Database Optimization Diagnostics", price=95.0)
            ])
            db.session.commit()
    app.run(debug=True, port=5000)