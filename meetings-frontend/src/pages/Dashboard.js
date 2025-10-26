import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import './Dashboard.css';

const Dashboard = () => {
    const [rooms, setRooms] = useState([]);
    const [newRoomName, setNewRoomName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchRooms = async () => {
            try {
                const response = await axios.get('http://localhost:5000/api/rooms');
                setRooms(response.data.rooms);
            } catch (err) {
                setError('Failed to fetch rooms.');
            } finally {
                setLoading(false);
            }
        };
        fetchRooms();
    }, []);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleCreateRoom = async (e) => {
        e.preventDefault();
        if (!newRoomName.trim()) return;
        try {
            const response = await axios.post('http://localhost:5000/api/rooms', { name: newRoomName });
            setRooms([response.data.room, ...rooms]);
            setNewRoomName('');
        } catch (err) {
            setError('Failed to create room.');
        }
    };

    const handleEndRoom = async (roomId) => {
        if (window.confirm('Are you sure you want to end this room?')) {
            try {
                await axios.delete(`http://localhost:5000/api/rooms/${roomId}`);
                setRooms(rooms.filter(room => room._id !== roomId));
            } catch (err) {
                setError('Failed to end room. You may not be the owner.');
            }
        }
    };

    const EmptyDashboard = () => (
        <div className="empty-dashboard-container">
            <div className="features-card">
                <h2>Welcome to Your Collaboration Hub!</h2>
                <p>It looks like there are no active rooms. Create one to get started!</p>
                <ul>
                    <li>🎥 <strong>HD Video Conferencing:</strong> Start your camera for face-to-face meetings.</li>
                    <li>🖥️ <strong>Screen Sharing:</strong> Present your ideas or projects with a single click.</li>
                    <li>🎨 <strong>Interactive Whiteboard:</strong> Draw, plan, and brainstorm together in real-time.</li>
                    <li>💬 <strong>Live Chat:</strong> Instantly message participants within your room.</li>
                </ul>
            </div>
        </div>
    );

    if (loading) return <div className="loading-fullscreen">Loading Dashboard...</div>;

    return (
        <div className="dashboard-page-wrapper">
            <header className="dashboard-header">
                <h1>Dashboard</h1>
                <button onClick={handleLogout} className="logout-btn">Logout</button>
            </header>

            <main className="dashboard-main-content">
                <form onSubmit={handleCreateRoom} className="create-room-form">
                    <input
                        type="text"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        placeholder="Enter new room name to create"
                        required
                    />
                    <button type="submit" className="join-btn">Create Room</button>
                </form>

                {error && <p className="error-message">{error}</p>}

                {rooms.length > 0 ? (
                    <div className="rooms-grid">
                        {rooms.map(room => (
                            <div className="room-card" key={room._id}>
                                <div className="room-card-header">
                                    <h2>{room.name}</h2>
                                    {user && room.createdBy._id === user.id && (
                                        <button onClick={() => handleEndRoom(room._id)} className="end-room-btn" title="End Room">×</button>
                                    )}
                                </div>
                                <p>Created by: {room.createdBy.username}</p>
                                <p>{room.participants.length} users online</p>
                                <Link to={`/room/${room._id}`} className="join-btn">Join Room</Link>
                            </div>
                        ))}
                    </div>
                ) : (
                    <EmptyDashboard />
                )}
            </main>
        </div>
    );
};

export default Dashboard;