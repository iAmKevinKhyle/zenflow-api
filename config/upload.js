export const UPLOAD_CONFIG = {
  profile: {
    folder: 'uploads/profiles/',
    allowedTypes: /jpeg|jpg|png/,
    maxSize: 2 * 1024 * 1024 // 2MB
  },
  document: {
    folder: 'uploads/documents/',
    allowedTypes: /pdf|doc|docx|jpeg|jpg|png/,
    maxSize: 10 * 1024 * 1024 // 10MB
  },
  payment: {
    folder: 'uploads/payments/',
    allowedTypes: /jpeg|jpg|png|pdf/,
    maxSize: 5 * 1024 * 1024 // 5MB
  }
};

export const FOLDER_LOC = {
  profile: 'uploads/profiles/',
  document: 'uploads/documents/',
  payment: 'uploads/payments/'
};