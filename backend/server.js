const express = require('express');
const mongoose = require('./local_mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

// Load environment variables from root directory first, fallback to current directory
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

const requestLogger = require('./middleware/logger');
const authGuard = require('./middleware/auth');
const Member = require('./models/Member');
const Trainer = require('./models/Trainer');
const ClassBooking = require('./models/ClassBooking');

const app = express();

// Global Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Database Connection
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fitzone';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB successfully.');
    seedDatabase();
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
  });

// Seed Database Function
async function seedDatabase() {
  try {
    // Seed trainers if empty
    const trainerCount = await Trainer.countDocuments();
    if (trainerCount === 0) {
      console.log('Seeding initial trainers...');
      const sampleTrainers = [
        { name: 'Alex Rivera', specialization: 'Strength & Conditioning', available: true },
        { name: 'Sarah Chen', specialization: 'Yoga & Mindfulness', available: true },
        { name: 'Marcus Johnson', specialization: 'HIIT & Cardio', available: false },
        { name: 'Elena Rostova', specialization: 'Pilates', available: true }
      ];
      await Trainer.insertMany(sampleTrainers);
      console.log('Trainers seeded successfully.');
    }

    // Seed a default admin & member if empty
    const memberCount = await Member.countDocuments();
    if (memberCount === 0) {
      console.log('Seeding initial member...');
      const sampleMember = {
        name: 'John Doe',
        email: 'member@fitzone.com',
        phone: '1234567890',
        membershipType: 'premium',
        role: 'member'
      };
      const sampleAdmin = {
        name: 'Admin User',
        email: 'admin@fitzone.com',
        phone: '9876543210',
        membershipType: 'platinum',
        role: 'admin'
      };
      await Member.create(sampleMember);
      await Member.create(sampleAdmin);
      console.log('Default members seeded.');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
}

// ================= ROUTE HANDLERS =================

// 1. POST /api/v1/auth/login
app.post('/api/v1/auth/login', async (req, res, next) => {
  try {
    const { email, role, name, membershipType, phone } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    // Find member by email
    let member = await Member.findOne({ email });

    // For exam convenience, if member does not exist, create them dynamically
    if (!member) {
      member = new Member({
        name: name || 'New Member',
        email,
        phone: phone || '0000000000',
        membershipType: membershipType || 'basic',
        role: role || 'member'
      });
      await member.save();
    }

    // Update role if explicitly provided in request (helpful for role switching in UI)
    if (role && member.role !== role) {
      member.role = role;
      await member.save();
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: member._id, email: member.email, role: member.role },
      process.env.JWT_SECRET || 'fitzone_jwt_secret',
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      member: {
        id: member._id,
        name: member.name,
        email: member.email,
        phone: member.phone,
        membershipType: member.membershipType,
        role: member.role
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. GET /api/v1/trainers (Public)
app.get('/api/v1/trainers', async (req, res, next) => {
  try {
    const trainers = await Trainer.find();
    res.status(200).json(trainers);
  } catch (error) {
    next(error);
  }
});

// 3. POST /api/v1/bookings (Protected)
app.post('/api/v1/bookings', authGuard, async (req, res, next) => {
  try {
    const { trainerId, className, date, timeSlot } = req.body;
    
    // Create new booking referencing the logged-in member
    const booking = new ClassBooking({
      memberId: req.member._id,
      trainerId,
      className,
      date,
      timeSlot
    });

    await booking.save();
    
    res.status(201).json({
      message: 'Class booked successfully',
      booking
    });
  } catch (error) {
    next(error);
  }
});

// 4. GET /api/v1/bookings/my (Protected)
app.get('/api/v1/bookings/my', authGuard, async (req, res, next) => {
  try {
    const bookings = await ClassBooking.find({ memberId: req.member._id })
      .populate('memberId', 'name email')
      .populate('trainerId', 'name specialization');
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
});

// 5. PATCH /api/v1/bookings/:id/status (Protected)
app.patch('/api/v1/bookings/:id/status', authGuard, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const booking = await ClassBooking.findById(id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    // Optional Check: Only the member who booked it or an admin can modify
    if (req.member.role !== 'admin' && booking.memberId.toString() !== req.member._id.toString()) {
      return res.status(403).json({ message: 'Access denied. You cannot modify this booking.' });
    }

    booking.status = status;
    await booking.save();

    res.status(200).json({
      message: `Booking status updated to ${status}`,
      booking
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/bookings (Admin only - to manage all roster in the lazy-loaded AdminPanel)
app.get('/api/v1/bookings', authGuard, async (req, res, next) => {
  try {
    if (req.member.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    const bookings = await ClassBooking.find()
      .populate('memberId', 'name email membershipType')
      .populate('trainerId', 'name specialization');
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/members (Admin only - manage members roster)
app.get('/api/v1/members', authGuard, async (req, res, next) => {
  try {
    if (req.member.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    const members = await Member.find();
    res.status(200).json(members);
  } catch (error) {
    next(error);
  }
});

// ================= GLOBAL ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error('Error Handler Triggered:', err);

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: messages
    });
  }

  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate key error',
      errors: [`The ${Object.keys(err.keyValue)[0]} entered is already registered.`]
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
