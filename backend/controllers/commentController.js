const Comment = require('../models/Comment');
const Post = require('../models/Post');

// @desc    Get comments for a post
// @route   GET /api/posts/:id/comments
// @access  Private
exports.getComments = async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate('user', 'name username profilePicture')
      .sort({ createdAt: 1 }); // Chronological order (oldest first)

    res.status(200).json({ success: true, comments });
  } catch (error) {
    console.error('Get Comments Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching comments' });
  }
};

// @desc    Create a comment on a post
// @route   POST /api/posts/:id/comments
// @access  Private
exports.createComment = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ success: false, message: 'Comment content cannot be empty' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const newComment = await Comment.create({
      user: req.user._id,
      post: post._id,
      content,
    });

    // Add comment ID reference to post
    post.comments.push(newComment._id);
    await post.save();

    // Populate user info for frontend display
    const comment = await Comment.findById(newComment._id)
      .populate('user', 'name username profilePicture');

    res.status(201).json({ success: true, comment });
  } catch (error) {
    console.error('Create Comment Error:', error);
    res.status(500).json({ success: false, message: 'Server error creating comment' });
  }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    const post = await Post.findById(comment.post);

    // Verify authorized user: Commenter or Post creator
    const isCommenter = comment.user.toString() === req.user._id.toString();
    const isPostOwner = post && post.user.toString() === req.user._id.toString();

    if (!isCommenter && !isPostOwner) {
      return res.status(401).json({ success: false, message: 'Unauthorized: You can only delete your own comments' });
    }

    // Remove comment reference from the Post
    if (post) {
      post.comments = post.comments.filter((cId) => cId.toString() !== comment._id.toString());
      await post.save();
    }

    // Delete comment
    await Comment.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete Comment Error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting comment' });
  }
};
