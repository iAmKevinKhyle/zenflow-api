import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { FOLDER_LOC } from '../config/upload.js';
import TopUpRequest from '../models/top-up.model.js';
import TherapistProfile from '../models/therapist-profile.model.js';

// Helper to get __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    View/Stream an uploaded file
// @route   GET /api/files/:type/:filename
export const getFile = async (req, res, next) => {
  try {
    const { type, filename } = req.params;
    const folder = FOLDER_LOC[type];

    if (!folder) return res.status(400).json({ message: "Invalid type" });

    if (req.user.role !== 'admin') {
      const fileUrlPath = `${folder}${filename}`;

      if (type === 'profile') {
        // Anyone can view profiles (or restrict to logged in users)
      } else if (type === 'document') {
        // Only the therapist who owns the ID/License can view it
        const therapist = await TherapistProfile.findOne({ userId: req.user._id });
        if (therapist.governmentIdUrl !== fileUrlPath && therapist.licenseUrl !== fileUrlPath) {
          return res.status(403).json({ message: "Access denied to this document." });
        }
      } else if (type === 'payment') {
        // Only the customer who made the top-up can view it
        const request = await TopUpRequest.findOne({ customerId: req.user._id, proofImageUrl: fileUrlPath });
        if (!request) return res.status(403).json({ message: "Access denied to this payment proof." });
      }
    }

    const filePath = path.join(__dirname, '..', folder, filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: "File not found" });

    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

// @desc    View avatar
// @route   GET /api/files/avatar/:filename
export const getAvatar = async (req, res, next) => {  
  try {
    const { filename } = req.params;
    const folder = FOLDER_LOC.profile;
    
    const filePath = path.join(__dirname, '..', folder, filename);
    console.log(filePath);
    
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: "File not found" });

    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};