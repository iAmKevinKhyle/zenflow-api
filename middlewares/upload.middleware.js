import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Define allowed upload types and their configs
const UPLOAD_CONFIG = {
  profile: {
    folder: 'uploads/profiles/',
    allowedTypes: /jpeg|jpg|png/,
    maxSize: 2 * 1024 * 1024 // 2MB
  },
  document: {
    folder: 'uploads/documents/',
    allowedTypes: /pdf|doc|docx/,
    maxSize: 10 * 1024 * 1024 // 10MB
  },
  payment: {
    folder: 'uploads/payments/',
    allowedTypes: /jpeg|jpg|png|pdf/,
    maxSize: 5 * 1024 * 1024 // 5MB
  }
};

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