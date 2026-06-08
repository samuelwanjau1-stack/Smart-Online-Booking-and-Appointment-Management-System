# Smart Online Booking & Appointment Management System

A secure, full-stack web application designed to digitize appointment scheduling and business service management. Built using a decoupled architecture with a **React** frontend interface and a **Flask REST API** backend powered by an object-relational database layout.

---

## 🚀 Main Features

- **User Authentication:** Secure registration and login portals utilizing stateless JSON Web Tokens (JWT).
- **Client Booking Dashboard:** Access-controlled dashboard allowing authorized clients to browse the active service catalog and book appointments dynamically.
- **Full CRUD Management:** Clients can create, read, update (reschedule), and delete (cancel) their appointment reservations.
- **Database Relationships:** Engineered using a structured relational model:
  - **One-to-Many:** One User can track multiple Appointments.
  - **Many-to-Many:** Users and Services link dynamically through the Appointments relational junction bridge.
- **Admin Management Terminal:** System administrators can audit bookings and manage the core service list.

---

## 🛠️ Technology Stack

### Frontend
- **React (Vite)**
- **React Router** (Client-side page navigation)
- **React Hooks** (`useState`, `useEffect`)
- **Axios** (Promise-based HTTP client for API consumption)
- **CSS3** (Responsive design frameworks)

### Backend
- **Flask Framework**
- **Flask-SQLAlchemy** (ORM mapping layer)
- **Flask-JWT-Extended** (Token authorization protocol management)
- **SQLite** (Relational SQL development database storage)

---

## 📂 Project Structure

```text
Smart-Online-Booking-and-Appointment-Management-System/
├── backend/
│   ├── app.py               # Flask application server, models, & REST endpoints
│   └── booking.db           # SQLite local database file (Auto-generated)
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Principal UI layout & dashboard logic view
│   │   ├── main.jsx         # React application mounting entry point
│   │   └── index.css        # System layout stylesheet configuration
│   ├── package.json         # Node package configuration dependencies
│   └── vite.config.js       # Vite build runner tooling system configuration
└── README.md                # Project documentation layout