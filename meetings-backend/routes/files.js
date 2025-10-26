const express = require('express');
const { uploadFile, getRoomFiles } = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/upload', protect, uploadFile);
router.get('/:roomId', protect, getRoomFiles);

module.exports = router;