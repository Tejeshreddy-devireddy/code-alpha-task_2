const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

// @desc    Get posts (All or Following Feed)
// @route   GET /api/posts
// @access  Private
exports.getPosts = async (req, res) => {
  try {
    let query = {};

    // Filter feed if 'feed=following' is set
    if (req.query.feed === 'following') {
      const currentUser = await User.findById(req.user._id);
      // Include posts from following list and current user's own posts
      query = { user: { $in: [...currentUser.following, req.user._id] } };
    }

    // Pagination setup
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const posts = await Post.find(query)
      .populate('user', 'name username profilePicture')
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit);

    const total = await Post.countDocuments(query);

    res.status(200).json({
      success: true,
      count: posts.length,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        totalPosts: total
      },
      posts
    });
  } catch (error) {
    console.error('Get Posts Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching feed posts' });
  }
};

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
exports.createPost = async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content && !req.file) {
      return res.status(400).json({ success: false, message: 'Please provide text content or an image' });
    }

    let imagePath = null;
    if (req.file) {
      // Save relative url path
      imagePath = 'uploads/' + req.file.filename;
    }

    const newPost = await Post.create({
      user: req.user._id,
      content: content || '',
      image: imagePath,
    });

    const post = await Post.findById(newPost._id)
      .populate('user', 'name username profilePicture');

    res.status(201).json({ success: true, post });
  } catch (error) {
    console.error('Create Post Error:', error);
    res.status(500).json({ success: false, message: 'Server error creating post' });
  }
};

// @desc    Update a post
// @route   PUT /api/posts/:id
// @access  Private
exports.updatePost = async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Verify ownership
    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Unauthorized action' });
    }

    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Text content is required to update' });
    }

    post.content = content;
    await post.save();

    post = await Post.findById(post._id)
      .populate('user', 'name username profilePicture');

    res.status(200).json({ success: true, post });
  } catch (error) {
    console.error('Update Post Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating post' });
  }
};

// @desc    Delete a post
// @route   DELETE /api/posts/:id
// @access  Private
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Verify ownership
    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Unauthorized action' });
    }

    // Cascade delete associated comments
    await Comment.deleteMany({ post: post._id });

    // Delete post itself
    await Post.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete Post Error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting post' });
  }
};

// @desc    Like a post
// @route   POST /api/posts/:id/like
// @access  Private
exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Prevent duplicate likes
    if (post.likes.includes(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Post is already liked' });
    }

    post.likes.push(req.user._id);
    await post.save();

    res.status(200).json({
      success: true,
      message: 'Post liked',
      likesCount: post.likes.length,
      likes: post.likes,
    });
  } catch (error) {
    console.error('Like Post Error:', error);
    res.status(500).json({ success: false, message: 'Server error liking post' });
  }
};

// @desc    Unlike a post
// @route   POST /api/posts/:id/unlike
// @access  Private
exports.unlikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Check if not liked
    if (!post.likes.includes(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Post is not liked yet' });
    }

    // Remove user ID from likes array
    post.likes = post.likes.filter((id) => id.toString() !== req.user._id.toString());
    await post.save();

    res.status(200).json({
      success: true,
      message: 'Post unliked',
      likesCount: post.likes.length,
      likes: post.likes,
    });
  } catch (error) {
    console.error('Unlike Post Error:', error);
    res.status(500).json({ success: false, message: 'Server error unliking post' });
  }
};
