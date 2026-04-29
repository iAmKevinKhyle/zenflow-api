import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
  maintenanceMode: {
    type: Boolean,
    default: false
  },
  maintenanceMessage: {
    type: String,
    default: "ZenFlow is currently undergoing scheduled maintenance. We'll be back shortly!"
  },
  allowedIPs: [String] // Optional: Allows Admin to access the site even during maintenance
}, { timestamps: true });

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;