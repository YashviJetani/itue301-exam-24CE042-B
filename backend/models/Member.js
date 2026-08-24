const mongoose = require('../local_mongoose');

const memberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address']
  },
  phone: {
    type: String
  },
  membershipType: {
    type: String,
    enum: {
      values: ['basic', 'premium', 'platinum'],
      message: '{VALUE} is not a valid membership type'
    },
    default: 'basic'
  },
  role: {
    type: String,
    enum: ['member', 'trainer', 'admin'],
    default: 'member'
  }
}, { timestamps: true });

module.exports = mongoose.model('Member', memberSchema);
