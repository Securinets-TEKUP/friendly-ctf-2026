const express = require('express');
const Post = require('../models/Post');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const posts = await Post.find({ status: 'approved' })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ posts });
});


router.post('/', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Write something before posting.' });
    }
    if (content.trim().length > 500) {
      return res.status(400).json({ error: 'Notes can be at most 500 characters.' });
    }

    const post = await Post.create({
      content: content.trim(),
      author: req.user.id,
      authorUsername: req.user.username,
      status: 'pending'
    });

    res.status(201).json({ post });
  } catch (err) {
    res.status(500).json({ error: 'Something went wrong while saving your note.' });
  }
});

router.get('/mine', requireAuth, async (req, res) => {
  const posts = await Post.find({ author: req.user.id }).sort({ createdAt: -1 });
  res.json({ posts });
});

router.get('/pending', requireAuth, requireAdmin, async (req, res) => {
  const posts = await Post.find({ status: 'pending' }).sort({ createdAt: 1 });
  res.json({ posts });
});



module.exports = router;
