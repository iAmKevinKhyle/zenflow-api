import mongoose from "mongoose";

const scheduleBlockSchema = new mongoose.Schema({
  therapistId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  date: { 
    type: Date, 
    required: true 
  },
  startTime: { 
    type: String, 
    required: true 
  }, 
  endTime: { 
    type: String, 
    required: true 
  },  
  type: { 
    type: String, 
    enum: ['booking', 'personal_block'], 
    required: true 
  },
  bookingId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Booking',
    required: function() { return this.type === 'booking'; } // Required only if it's a booking
  }
}, { timestamps: true });

// Prevent overlapping blocks for the same therapist
scheduleBlockSchema.index({ therapistId: 1, date: 1, startTime: 1 }, { unique: true });

const ScheduleBlock = mongoose.model('ScheduleBlock', scheduleBlockSchema);

export default ScheduleBlock;