/**
 * OrangeChain Seed Script
 * Creates demo accounts for testing all three roles.
 * Run: node seed.js
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/orangechain';

const userSchema = new mongoose.Schema({
  name: String, email: { type: String, unique: true },
  password: String, role: String,
  walletAddress: { type: String, default: '' },
  trustScore: { type: Number, default: 100 },
  totalSales: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const produceSchema = new mongoose.Schema({
  farmerId: mongoose.Schema.Types.ObjectId,
  name: String, quantity: Number, pricePerKg: Number,
  location: String, status: { type: String, default: 'Available' },
  createdAt: { type: Date, default: Date.now }
});
const Produce = mongoose.model('Produce', produceSchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  const salt = await bcrypt.genSalt(10);

  const users = [
    { name: 'Ravi Sharma', email: 'farmer@demo.com', password: await bcrypt.hash('demo123', salt), role: 'farmer', walletAddress: 'farmer@okaxis', trustScore: 95 },
    { name: 'Priya Patel', email: 'buyer@demo.com',  password: await bcrypt.hash('demo123', salt), role: 'buyer',  trustScore: 98 },
    { name: 'Suresh Nair', email: 'trader@demo.com', password: await bcrypt.hash('demo123', salt), role: 'trader', trustScore: 92 },
  ];

  for (const u of users) {
    try {
      await User.findOneAndUpdate({ email: u.email }, u, { upsert: true, new: true });
      console.log(`✅ Created/updated: ${u.role} — ${u.email} (password: demo123)`);
    } catch (e) {
      console.error(`⚠️  ${u.email}: ${e.message}`);
    }
  }

  // Add some sample produce listings
  const farmer = await User.findOne({ email: 'farmer@demo.com' });
  if (farmer) {
    const listings = [
      { farmerId: farmer._id, name: 'Nagpur Oranges (Premium)', quantity: 5000, pricePerKg: 52, location: 'Nagpur APMC, Maharashtra' },
      { farmerId: farmer._id, name: 'Nagpur Oranges',           quantity: 3200, pricePerKg: 46, location: 'Wardha, Maharashtra' },
    ];
    for (const p of listings) {
      const existing = await Produce.findOne({ farmerId: farmer._id, name: p.name });
      if (!existing) {
        await Produce.create(p);
        console.log(`✅ Created listing: ${p.name}`);
      }
    }
  }

  console.log('\n📋 Demo credentials:');
  console.log('  Farmer: farmer@demo.com / demo123');
  console.log('  Buyer:  buyer@demo.com  / demo123');
  console.log('  Trader: trader@demo.com / demo123');
  await mongoose.disconnect();
}

seed().catch(console.error);
