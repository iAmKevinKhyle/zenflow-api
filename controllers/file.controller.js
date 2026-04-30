import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { FOLDER_LOC } from '../config/upload.js';

// Helper to get __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


// @desc    View/Stream an uploaded file
// @route   GET /api/files/:type/:filename
export const getFile = async (req, res, next) => {
  try {
    const { type, filename } = req.params;

    // 1. Validate type
    const folder = FOLDER_LOC[type];
    if (!folder) {
      return res.status(400).json({ success: false, message: "Invalid file type." });
    }

    // 2. Construct absolute path
    // Assuming this file is in 'controllers/', we go up one level to 'uploads/'
    const filePath = path.join(__dirname, '..', folder, filename);

    // 3. Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    // 4. Stream the file
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};