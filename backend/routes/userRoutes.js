const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getUserProfile,
  updateProfile,
  searchUsers,
  followUser,
  unfollowUser,
  getSuggestedUsers,
} = require('../controllers/userController');

// All routes here require authentication
router.use(protect);

router.get('/search', searchUsers);
router.get('/suggested', getSuggestedUsers);
router.put('/profile', upload.single('profilePicture'), updateProfile);
router.get('/:id', getUserProfile);
router.post('/:id/follow', followUser);
router.post('/:id/unfollow', unfollowUser);

module.exports = router;
