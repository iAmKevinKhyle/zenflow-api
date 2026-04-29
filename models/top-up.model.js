import mongoose from "mongoose";

const topUpRequestSchema = new mongoose.Schema({
  customerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true 
  },
  referenceNumber: { 
    type: String, 
    required: true,
    unique: true 
  },
  proofImageUrl: { 
    type: String, 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending' 
  },
  adminNotes: { type: String }
}, { timestamps: true });

const TopUpRequest = mongoose.model('TopUpRequest', topUpRequestSchema);

export default TopUpRequest;