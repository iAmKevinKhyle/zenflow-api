import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { UPLOAD_CONFIG } from '../config/upload.js';

// Ensure folder exists
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Factory function
export const createUploader = (type = 'document') => {
  const config = UPLOAD_CONFIG[type];

  if (!config) {
    throw new Error(`Invalid upload type: ${type}`);
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      ensureDir(config.folder);
      cb(null, config.folder);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const uniqueName = `${type}-${Date.now()}${ext}`;
      cb(null, uniqueName);
    }
  });

  const fileFilter = (req, file, cb) => {
    const extname = config.allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = config.allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error(`Invalid file type for ${type}`));
    }
  };

  return multer({
    storage,
    limits: { fileSize: config.maxSize },
    fileFilter
  });
};

export const deleteUploadedFileAsync = async (filePath) => {
  try {
    if (!filePath) return;

    const normalizedPath = path.resolve(filePath);
    const uploadsRoot = path.resolve('uploads');

    if (!normalizedPath.startsWith(uploadsRoot)) {
      throw new Error('Invalid file path');
    }

    await fs.promises.unlink(normalizedPath);
    console.log(`File deleted: ${normalizedPath}`);
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.warn('File already deleted or not found');
    } else {
      console.error('Error deleting file:', error.message);
    }
  }
};