import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// ─── POST send a message ──────────────────────────────────────────────────
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { receiverId, text, produceId } = req.body;
    if (!receiverId || !text?.trim()) {
      return res.status(400).json({ msg: 'receiverId and text are required' });
    }
    if (receiverId === req.user.id) {
      return res.status(400).json({ msg: 'Cannot message yourself' });
    }
    const receiver = await User.findById(receiverId).select('name role');
    if (!receiver) return res.status(404).json({ msg: 'Recipient not found' });

    const msg = new Message({
      senderId:   req.user.id,
      receiverId,
      text:       text.trim(),
      produceId:  produceId || null
    });
    await msg.save();
    await msg.populate('senderId', 'name role');
    await msg.populate('receiverId', 'name role');
    res.json(msg);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

// ─── GET conversation between current user and another user ───────────────
router.get('/conversation/:userId', authMiddleware, async (req, res) => {
  try {
    const otherId = req.params.userId;
    const messages = await Message.find({
      $or: [
        { senderId: req.user.id, receiverId: otherId },
        { senderId: otherId, receiverId: req.user.id }
      ]
    })
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role')
      .sort({ createdAt: 1 });

    // Mark incoming messages as read
    await Message.updateMany(
      { senderId: otherId, receiverId: req.user.id, read: false },
      { read: true }
    );

    res.json(messages);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

// ─── GET all conversations (inbox — latest message per contact) ───────────
router.get('/inbox', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const messages = await Message.find({
      $or: [{ senderId: uid }, { receiverId: uid }]
    })
      .populate('senderId',   'name role')
      .populate('receiverId', 'name role')
      .sort({ createdAt: -1 });

    // Deduplicate: keep only latest message per conversation partner
    const seen = new Map();
    for (const m of messages) {
      const otherId = m.senderId._id.toString() === uid ? m.receiverId._id.toString() : m.senderId._id.toString();
      if (!seen.has(otherId)) seen.set(otherId, m);
    }

    // Count unread per partner
    const unread = await Message.aggregate([
      { $match: { receiverId: new (await import('mongoose')).default.Types.ObjectId(uid), read: false } },
      { $group: { _id: '$senderId', count: { $sum: 1 } } }
    ]);
    const unreadMap = {};
    unread.forEach(u => { unreadMap[u._id.toString()] = u.count; });

    const conversations = [...seen.values()].map(m => {
      const otherId = m.senderId._id.toString() === uid ? m.receiverId._id.toString() : m.senderId._id.toString();
      return { ...m.toObject(), unreadCount: unreadMap[otherId] || 0 };
    });

    res.json(conversations);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

// ─── GET unread count ─────────────────────────────────────────────────────
router.get('/unread-count', authMiddleware, async (req, res) => {
  try {
    const count = await Message.countDocuments({ receiverId: req.user.id, read: false });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

export default router;
