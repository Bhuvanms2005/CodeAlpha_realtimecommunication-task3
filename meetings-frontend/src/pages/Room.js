import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import io from 'socket.io-client';
import axios from 'axios';
import Whiteboard from '../components/Whiteboard';
import VideoConference from '../components/VideoConference';
import './Room.css';

const Room = () => {
    const { id: roomId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [roomDetails, setRoomDetails] = useState(null);
    const [activeTab, setActiveTab] = useState('chat');
    const [messages, setMessages] = useState([]);
    const [usersInRoom, setUsersInRoom] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [localStream, setLocalStream] = useState(null);
    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        const fetchRoomData = async () => {
            try {
                const [messagesRes, roomRes] = await Promise.all([
                    axios.get(`http://localhost:5000/api/rooms/${roomId}/messages`),
                    axios.get(`http://localhost:5000/api/rooms/${roomId}`)
                ]);
                setMessages(messagesRes.data.messages);
                setRoomDetails(roomRes.data.room);
            } catch (error) {
                alert('Room not found or has been ended.');
                navigate('/dashboard');
            }
        };
        fetchRoomData();

        socketRef.current = io('http://localhost:5000');
        const socket = socketRef.current;
        
        socket.on('connect', () => socket.emit('join-room', roomId, user.id, { username: user.username }));
        socket.on('receive-message', (message) => setMessages(prev => [...prev, message]));
        socket.on('room-users', (users) => setUsersInRoom(users));
        socket.on('user-disconnected', (userId) => setUsersInRoom(prev => prev.filter(u => u.userId !== userId)));
        socket.on('meeting-ended', () => {
            alert('The host has ended the meeting.');
            navigate('/dashboard');
        });

        return () => {
            if (localStream) localStream.getTracks().forEach(track => track.stop());
            socket.disconnect();
        };
    }, [roomId, user, navigate]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (newMessage.trim()) {
            socketRef.current.emit('send-message', { roomId, text: newMessage, sender: { id: user.id } });
            setNewMessage('');
        }
    };

    const handleEndMeeting = async () => {
        if (window.confirm('Are you sure you want to end this meeting for everyone?')) {
            try {
                await axios.delete(`http://localhost:5000/api/rooms/${roomId}`);
                socketRef.current.emit('end-meeting', roomId);
                navigate('/dashboard');
            } catch (error) {
                alert('Failed to end the meeting.');
            }
        }
    };
    
    const copyMeetingLink = () => {
        navigator.clipboard.writeText(window.location.href);
        alert('Meeting link copied to clipboard!');
    };

    return (
        <div className="chat-container">
            <header className="chat-header">
                <div className="header-left">
                    <button onClick={copyMeetingLink} className="share-link-btn">Share Link</button>
                    {roomDetails && user && roomDetails.createdBy._id === user.id && (
                        <button onClick={handleEndMeeting} className="end-meeting-btn">End Meeting</button>
                    )}
                </div>
                <div className="room-tabs">
                    <button onClick={() => setActiveTab('chat')} className={activeTab === 'chat' ? 'active' : ''}>Chat</button>
                    <button onClick={() => setActiveTab('whiteboard')} className={activeTab === 'whiteboard' ? 'active' : ''}>Whiteboard</button>
                    <button onClick={() => setActiveTab('video')} className={activeTab === 'video' ? 'active' : ''}>Conference</button>
                </div>
                <Link to="/dashboard" className="leave-btn">Leave Room</Link>
            </header>
            <main className="chat-main">
                {activeTab === 'chat' && (
                    <>
                        <div className="chat-sidebar">
                            <h3>Users</h3>
                            <ul id="users">{usersInRoom.map(u => <li key={u.userId}>{u.userData.username}</li>)}</ul>
                        </div>
                        <div className="chat-messages">
                            {messages.map((msg) => (
                                <div key={msg._id} className={`message ${msg.sender._id === user.id ? 'self' : ''}`}>
                                    <p className="meta">{msg.sender.username} <span>{new Date(msg.createdAt).toLocaleTimeString()}</span></p>
                                    <p className="text">{msg.text}</p>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                    </>
                )}
                {activeTab === 'whiteboard' && socketRef.current && <Whiteboard socket={socketRef.current} roomId={roomId} />}
                {activeTab === 'video' && <VideoConference localStream={localStream} setLocalStream={setLocalStream} />}
            </main>
            {activeTab === 'chat' && (
                <footer className="chat-form-container">
                    <form id="chat-form" onSubmit={handleSendMessage}>
                        <input id="msg" type="text" placeholder="Enter Message" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} required autoComplete="off" />
                        <button type="submit" className="send-btn">Send</button>
                    </form>
                </footer>
            )}
        </div>
    );
};

export default Room;