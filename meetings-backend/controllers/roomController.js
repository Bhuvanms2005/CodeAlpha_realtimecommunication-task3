const Room = require('../models/Room');
const Message = require('../models/Message');

exports.createRoom = async (req, res) => {
    try {
        const { name, description } = req.body;
        const room = await Room.create({
            name,
            description,
            createdBy: req.user.id,
            participants: [{ user: req.user.id }],
        });
        const populatedRoom = await Room.findById(room._id).populate('createdBy', 'username avatar');
        res.status(201).json({ room: populatedRoom });
    } catch (error) {
        res.status(500).json({ message: 'Error creating room' });
    }
};

exports.getRooms = async (req, res) => {
    try {
        const rooms = await Room.find({ isActive: true })
            .populate('createdBy', 'username avatar')
            .populate('participants.user', 'username avatar')
            .sort({ createdAt: -1 });
        res.json({ rooms });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching rooms' });
    }
};

exports.getRoom = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id)
            .populate('createdBy', 'username avatar')
            .populate('participants.user', 'username avatar');
        if (!room || !room.isActive) {
            return res.status(404).json({ message: 'Room not found' });
        }
        res.json({ room });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching room' });
    }
};

exports.getRoomMessages = async (req, res) => {
    try {
        const messages = await Message.find({ room: req.params.id })
            .sort({ createdAt: 'asc' })
            .populate('sender', 'username avatar');
        res.json({ messages });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching messages' });
    }
};

exports.joinRoom = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room || !room.isActive) {
            return res.status(404).json({ message: 'Room not found' });
        }
        const isAlreadyParticipant = room.participants.some(p => p.user.toString() === req.user.id);
        if (!isAlreadyParticipant) {
            room.participants.push({ user: req.user.id });
            await room.save();
        }
        const populatedRoom = await Room.findById(room._id)
            .populate('createdBy', 'username avatar')
            .populate('participants.user', 'username avatar');
        res.json({ room: populatedRoom });
    } catch (error) {
        res.status(500).json({ message: 'Error joining room' });
    }
};

exports.endRoom = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }
        if (room.createdBy.toString() !== req.user.id) {
            return res.status(403).json({ message: 'User not authorized to end this room' });
        }
        room.isActive = false;
        await room.save();
        res.json({ message: 'Room ended successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error ending room' });
    }
};