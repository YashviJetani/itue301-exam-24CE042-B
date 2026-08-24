const mongoose = require('../local_mongoose');

const classBookingSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: [true, 'Member ID is required']
  },
  trainerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trainer',
    required: [true, 'Trainer ID is required']
  },
  className: {
    type: String,
    required: [true, 'Class name is required']
  },
  date: {
    type: Date,
    required: [true, 'Booking date is required']
  },
  timeSlot: {
    type: String,
    required: [true, 'Time slot is required']
  },
  status: {
    type: String,
    enum: {
      values: ['booked', 'attended', 'cancelled'],
      message: '{VALUE} is not a valid status'
    },
    default: 'booked'
  }
}, { timestamps: true });

module.exports = mongoose.model('ClassBooking', classBookingSchema);
