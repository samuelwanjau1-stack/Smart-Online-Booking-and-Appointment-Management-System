import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './index.css'; // Import explicit CSS module

// ----------------- LOGIN / REGISTER PAGE COMPONENT -----------------
function LoginView({ setToken }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleAuthentication = async (endpoint) => {
    if (!username || !password) return alert("Please fill out all credentials.");
    try {
      const res = await axios.post(`http://localhost:5000/auth/${endpoint}`, { username, password });
      if (res.data.access_token) {
        const tokenStr = res.data.access_token;
        const payload = JSON.parse(atob(tokenStr.split('.')[1]));
        const adminFlag = payload.sub.split(':')[1];

        localStorage.setItem('token', tokenStr);
        localStorage.setItem('isAdmin', adminFlag);
        setToken(tokenStr);
        
        if (adminFlag === '1') navigate('/admin');
        else navigate('/dashboard');
      } else {
        alert(res.data.msg || "Success! Proceed to login.");
      }
    } catch (err) { alert("Invalid credentials or server connection failure."); }
  };

  return (
    <div style={{ background: '#fff', padding: '30px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
      <h3 style={{ marginTop: '0', color: '#34495e' }}>Security Gateway Authorization</h3>
      <input style={{ display: 'block', margin: '10px 0', padding: '10px', width: '100%', borderRadius: '4px', border: '1px solid #cbd5e1' }} placeholder="Username (Type 'SystemAdmin' to create admin)" onChange={e => setUsername(e.target.value)} />
      <input style={{ display: 'block', margin: '10px 0 20px 0', padding: '10px', width: '100%', type: 'password', borderRadius: '4px', border: '1px solid #cbd5e1' }} type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} />
      <button style={{ marginRight: '10px', padding: '10px 20px', background: '#2ecc71', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }} type="button" onClick={() => handleAuthentication('login')}>Log In</button>
      <button style={{ padding: '10px 20px', background: '#3498db', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }} type="button" onClick={() => handleAuthentication('register')}>Register Profile</button>
    </div>
  );
}

// ----------------- CLIENT DASHBOARD PAGE COMPONENT -----------------
function DashboardView({ token, handleLogout }) {
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [svcId, setSvcId] = useState('');
  const [date, setDate] = useState('');
  const [editId, setEditId] = useState(null);
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/api/services').then(r => setServices(r.data));
    fetchUserBookings();
  }, []);

  const fetchUserBookings = async () => {
    const res = await axios.get('http://localhost:5000/api/appointments', { headers: { 'Authorization': `Bearer ${token}` } });
    setAppointments(res.data);
  };

  const executeNewBooking = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/appointments', { service_id: parseInt(svcId), date }, { headers: { 'Authorization': `Bearer ${token}` } });
    alert("Slot Locked!");
    fetchUserBookings();
  };

  const handleUpdateDate = async (id) => {
    await axios.put(`http://localhost:5000/api/appointments/${id}`, { date: newDate }, { headers: { 'Authorization': `Bearer ${token}` } });
    setEditId(null);
    fetchUserBookings();
  };

  const cancelBooking = async (id) => {
    await axios.delete(`http://localhost:5000/api/appointments/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
    fetchUserBookings();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#eef2f7', padding: '10px 20px', borderRadius: '6px' }}>
        <span>Role: <b>Client Profile</b></span>
        <button style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '4px', cursor: 'pointer' }} onClick={handleLogout}>Sign Out</button>
      </div>
      <h3 style={{ marginTop: '25px' }}>Schedule an Appointment Slot</h3>
      <form onSubmit={executeNewBooking} style={{ background: '#fafafa', padding: '20px', borderRadius: '8px', border: '1px solid #eaeaea' }}>
        <select style={{ display: 'block', width: '100%', padding: '10px', marginBottom: '15px' }} onChange={e => setSvcId(e.target.value)} required>
          <option value="">-- Choose from Active Catalog --</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name} - ${s.price}</option>)}
        </select>
        <input style={{ display: 'block', width: '100%', padding: '10px', marginBottom: '20px' }} type="datetime-local" onChange={e => setDate(e.target.value)} required />
        <button style={{ background: '#34495e', color: '#fff', padding: '12px', width: '100%', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }} type="submit">Confirm and Lock Appointment</button>
      </form>
      <h3 style={{ marginTop: '30px' }}>Your Appointments Queue</h3>
      {appointments.map(a => (
        <div key={a.id} style={{ background: '#fff', padding: '15px', margin: '10px 0', borderRadius: '4px', borderLeft: '5px solid #2ecc71', boxShadow: '0 2px 4px rgba(0,0,0,0.04)' }}>
          <h4>{a.service} - <span style={{ color: '#7f8c8d', fontSize: '14px' }}>{a.date}</span></h4>
          {editId === a.id ? (
            <div>
              <input type="datetime-local" style={{ padding: '5px', marginRight: '10px' }} onChange={e => setNewDate(e.target.value)} />
              <button style={{ background: '#2ecc71', color: '#fff', border: 'none', padding: '6px 10px', marginRight: '5px' }} onClick={() => handleUpdateDate(a.id)}>Save</button>
              <button style={{ background: '#95a5a6', color: '#fff', border: 'none', padding: '6px 10px' }} onClick={() => setEditId(null)}>Cancel</button>
            </div>
          ) : (
            <div>
              <button style={{ background: '#f39c12', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', marginRight: '10px' }} onClick={() => setEditId(a.id)}>Reschedule (Update)</button>
              <button style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => cancelBooking(a.id)}>Cancel Booking</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ----------------- ADMIN DASHBOARD PAGE COMPONENT -----------------
function AdminView({ token, handleLogout }) {
  const [adminAppointments, setAdminAppointments] = useState([]);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');

  useEffect(() => { fetchAdminData(); }, []);

  const fetchAdminData = async () => {
    const res = await axios.get('http://localhost:5000/api/admin/appointments', { headers: { 'Authorization': `Bearer ${token}` } });
    setAdminAppointments(res.data);
  };

  const createNewServiceByAdmin = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/services', { name: newSvcName, price: parseFloat(newSvcPrice) });
    alert("Service Appended!");
    setNewSvcName(''); setNewSvcPrice('');
  };

  const revokeBooking = async (id) => {
    await axios.delete(`http://localhost:5000/api/appointments/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
    fetchAdminData();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#34495e', color: '#fff', padding: '10px 20px', borderRadius: '6px' }}>
        <span><b>SYSTEM CONTROL CENTRE (ADMIN)</b></span>
        <button style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '4px', cursor: 'pointer' }} onClick={handleLogout}>Sign Out</button>
      </div>
      <h3 style={{ marginTop: '25px' }}>Expand Service Catalog</h3>
      <form onSubmit={createNewServiceByAdmin} style={{ background: '#fcfcfc', padding: '20px', borderRadius: '8px', border: '1px solid #ddd', display: 'flex', gap: '10px' }}>
        <input style={{ padding: '8px', flex: 2 }} placeholder="Service Designation Name" value={newSvcName} onChange={e => setNewSvcName(e.target.value)} required />
        <input style={{ padding: '8px', flex: 1 }} type="number" placeholder="Cost ($)" value={newSvcPrice} onChange={e => setNewSvcPrice(e.target.value)} required />
        <button style={{ background: '#27ae60', color: '#fff', border: 'none', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer' }} type="submit">Append</button>
      </form>
      <h3 style={{ marginTop: '35px', color: '#c0392b' }}>Global Systems Operations Audit</h3>
      {adminAppointments.map(a => (
        <div key={a.id} style={{ background: '#fff', padding: '15px', margin: '10px 0', borderRadius: '4px', border: '1px solid #ddd', borderLeft: '5px solid #3498db', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>Client: </strong><span style={{ background: '#e8f4fd', padding: '2px 6px', color: '#2980b9' }}>{a.user}</span><br />
            <span><b>Service:</b> {a.service} | <b>Time:</b> {a.date}</span>
          </div>
          <button style={{ background: '#c0392b', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => revokeBooking(a.id)}>Revoke</button>
        </div>
      ))}
    </div>
  );
}

// ----------------- CENTRAL APPLICATION ROOT & ROUTER -----------------
export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  const handleLogout = () => {
    localStorage.clear();
    setToken('');
  };

  return (
    <BrowserRouter>
      <div style={{ padding: '30px', maxWidth: '750px', margin: '0 auto' }}>
        <h1 style={{ textAlign: 'center', color: '#2c3e50', marginBottom: '5px' }}>Smart Online Booking Portal</h1>
        <p style={{ textAlign: 'center', color: '#7f8c8d', fontSize: '14px', marginBottom: '25px' }}>Production-Ready Full-Stack System Environment</p>
        
        <Routes>
          <Route path="/" element={!token ? <LoginView setToken={setToken} /> : (localStorage.getItem('isAdmin') === '1' ? <Navigate to="/admin" /> : <Navigate to="/dashboard" />)} />
          <Route path="/dashboard" element={token ? <DashboardView token={token} handleLogout={handleLogout} /> : <Navigate to="/" />} />
          <Route path="/admin" element={token && localStorage.getItem('isAdmin') === '1' ? <AdminView token={token} handleLogout={handleLogout} /> : <Navigate to="/" />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}