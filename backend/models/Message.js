import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  senderId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  produceId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Produce', default: null },
  text:       { type: String, required: true, maxlength: 1000 },
  read:       { type: Boolean, default: false },
  createdAt:  { type: Date, default: Date.now }
});

messageSchema.index({ senderId: 1, receiverId: 1 });
messageSchema.index({ receiverId: 1, read: 1 });

export default mongoose.model('Message', messageSchema);
