const User = require('../models/User');
const Post = require('../models/Post');
const mongoose = require('mongoose');

// @desc    Get user profile by ID or Username
// @route   GET /api/users/:id
// @access  Private
exports.getUserProfile = async (req, res) => {
  try {
    const identifier = req.params.id;
    let user;

    // Check if identifier is a valid MongoDB ObjectId
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      user = await User.findById(identifier);
    }

    // If not found by ID or not a valid ID, search by username
    if (!user) {
      user = await User.findOne({ username: identifier.toLowerCase() });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Fetch posts created by this user
    const posts = await Post.find({ user: user._id })
      .populate('user', 'name username profilePicture')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profilePicture: user.profilePicture,
        followers: user.followers,
        following: user.following,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        postsCount: posts.length,
        createdAt: user.createdAt,
      },
      posts,
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching user profile' });
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, bio } = req.body;

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;

    if (req.file) {
      // Save relative path: uploads/filename.ext
      user.profilePicture = 'uploads/' + req.file.filename;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profilePicture: user.profilePicture,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        followers: user.followers,
        following: user.following,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating profile' });
  }
};

// @desc    Search users by name or username
// @route   GET /api/users/search
// @access  Private
exports.searchUsers = async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(200).json({ success: true, users: [] });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { name: { $regex: query, $options: 'i' } },
      ],
      _id: { $ne: req.user._id }, // Exclude current user
    }).select('name username bio profilePicture followers following');

    res.status(200).json({ success: true, users });
  } catch (error) {
    console.error('Search Users Error:', error);
    res.status(500).json({ success: false, message: 'Server error searching users' });
  }
};

// @desc    Follow a user
// @route   POST /api/users/:id/follow
// @access  Private
exports.followUser = async (req, res) => {
  try {
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!userToFollow) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (userToFollow._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    // Check if already following
    if (currentUser.following.includes(userToFollow._id)) {
      return res.status(400).json({ success: false, message: 'You are already following this user' });
    }

    // Update follow/followers lists
    currentUser.following.push(userToFollow._id);
    userToFollow.followers.push(currentUser._id);

    await currentUser.save();
    await userToFollow.save();

    res.status(200).json({
      success: true,
      message: `Successfully followed @${userToFollow.username}`,
      currentUser: {
        following: currentUser.following,
        followingCount: currentUser.following.length,
      },
      followedUser: {
        followers: userToFollow.followers,
        followersCount: userToFollow.followers.length,
      },
    });
  } catch (error) {
    console.error('Follow Error:', error);
    res.status(500).json({ success: false, message: 'Server error during follow action' });
  }
};

// @desc    Unfollow a user
// @route   POST /api/users/:id/unfollow
// @access  Private
exports.unfollowUser = async (req, res) => {
  try {
    const userToUnfollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!userToUnfollow) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Check if not following
    if (!currentUser.following.includes(userToUnfollow._id)) {
      return res.status(400).json({ success: false, message: 'You are not following this user' });
    }

    // Remove from follow/followers lists
    currentUser.following = currentUser.following.filter(
      (id) => id.toString() !== userToUnfollow._id.toString()
    );
    userToUnfollow.followers = userToUnfollow.followers.filter(
      (id) => id.toString() !== currentUser._id.toString()
    );

    await currentUser.save();
    await userToUnfollow.save();

    res.status(200).json({
      success: true,
      message: `Successfully unfollowed @${userToUnfollow.username}`,
      currentUser: {
        following: currentUser.following,
        followingCount: currentUser.following.length,
      },
      followedUser: {
        followers: userToUnfollow.followers,
        followersCount: userToUnfollow.followers.length,
      },
    });
  } catch (error) {
    console.error('Unfollow Error:', error);
    res.status(500).json({ success: false, message: 'Server error during unfollow action' });
  }
};

// @desc    Get suggested users based on mutual followers
// @route   GET /api/users/suggested
// @access  Private
exports.getSuggestedUsers = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Find all users who are not the current user and not currently followed
    const potentialSuggestions = await User.find({
      _id: { $ne: currentUser._id, $nin: currentUser.following },
    }).select('name username bio profilePicture followers');

    // Map each user to include a mutualCount
    const suggestionsMapped = potentialSuggestions.map((user) => {
      // Find intersection of currentUser.following and user.followers
      const mutuals = user.followers.filter((followerId) =>
        currentUser.following.map((id) => id.toString()).includes(followerId.toString())
      );

      return {
        _id: user._id,
        name: user.name,
        username: user.username,
        bio: user.bio,
        profilePicture: user.profilePicture,
        mutualCount: mutuals.length,
        followers: user.followers,
      };
    });

    // Sort users by number of mutual followers (descending)
    suggestionsMapped.sort((a, b) => b.mutualCount - a.mutualCount);

    // Select top 5
    const suggestions = suggestionsMapped.slice(0, 5);

    res.status(200).json({ success: true, users: suggestions });
  } catch (error) {
    console.error('Get Suggested Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching suggested users' });
  }
};
