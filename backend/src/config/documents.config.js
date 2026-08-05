const path = require('node:path');

const DEFAULT_STORAGE_DIR = path.resolve(__dirname, '../../storage');
const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const DEFAULT_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];

function getStorageDir() {
  if (!process.env.STORAGE_DIR) {
    return DEFAULT_STORAGE_DIR;
  }

  return path.resolve(process.cwd(), process.env.STORAGE_DIR);
}

function getMaxFileSizeBytes() {
  const rawValue = Number(process.env.MAX_FILE_SIZE_BYTES);

  if (!Number.isFinite(rawValue) || rawValue <= 0) {
    return DEFAULT_MAX_FILE_SIZE_BYTES;
  }

  return rawValue;
}

function getAllowedMimeTypes() {
  const rawValue = process.env.ALLOWED_MIME_TYPES;

  if (!rawValue) {
    return DEFAULT_ALLOWED_MIME_TYPES;
  }

  return rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

module.exports = {
  storageDir: getStorageDir(),
  maxFileSizeBytes: getMaxFileSizeBytes(),
  allowedMimeTypes: getAllowedMimeTypes()
};