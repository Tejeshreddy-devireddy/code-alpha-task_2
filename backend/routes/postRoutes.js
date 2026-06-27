const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getPosts,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
} = require('../controllers/postController');

// Require authentication for all post endpoints
router.use(protect);

router.route('/')
  .get(getPosts)
  .post(upload.single('image'), createPost);

router.route('/:id')
  .put(updatePost)
  .delete(deletePost);

router.post('/:id/like', likePost);
router.post('/:id/unlike', unlikePost);

module.exports = router;
