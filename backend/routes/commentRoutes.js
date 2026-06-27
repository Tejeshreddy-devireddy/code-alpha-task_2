const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getComments,
  createComment,
  deleteComment,
} = require('../controllers/commentController');

// All comments routes require authentication
router.use(protect);

// Nested post comment endpoints
router.get('/posts/:id/comments', getComments);
router.post('/posts/:id/comments', createComment);

// Direct comment endpoints
router.delete('/comments/:id', deleteComment);

module.exports = router;
