require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const fileRoutes = require('./routes/files');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/files', fileRoutes);

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/realtime-app', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

const db = mongoose.connection;
db.once('open', () => console.log('Connected to MongoDB'));
db.on('error', console.error.bind(console, 'connection error:'));

const connectedUsers = new Map();

io.on('connection', (socket) => {
    socket.on('join-room', (roomId, userId, userData) => {
        socket.join(roomId);
        connectedUsers.set(socket.id, { userId, roomId, userData });
        socket.to(roomId).emit('user-connected', { userId, userData });
        const roomUsers = Array.from(connectedUsers.values()).filter(user => user.roomId === roomId);
        io.to(roomId).emit('room-users', roomUsers);
    });

    socket.on('send-message', async (data) => {
        try {
            const message = new Message({ text: data.text, sender: data.sender.id, room: data.roomId });
            await message.save();
            const populatedMessage = await Message.findById(message._id).populate('sender', 'username avatar');
            io.to(data.roomId).emit('receive-message', populatedMessage);
        } catch (error) {
            console.error('Error saving message:', error);
        }
    });

    socket.on('end-meeting', (roomId) => {
        socket.to(roomId).emit('meeting-ended');
    });

    socket.on('disconnect', () => {
        const userData = connectedUsers.get(socket.id);
        if (userData) {
            socket.to(userData.roomId).emit('user-disconnected', userData.userId);
            connectedUsers.delete(socket.id);
        }
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));