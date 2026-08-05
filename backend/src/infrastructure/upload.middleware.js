const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');

const { ServiceError } = require('../services/documents.service');
const { storageDir, maxFileSizeBytes, allowedMimeTypes } = require('../config/documents.config');

const allowedMimeTypeSet = new Set(allowedMimeTypes);

const storage = multer.diskStorage({
  destination(req, file, callback) {
    fs.mkdir(storageDir, { recursive: true }, (error) => {
      callback(error, storageDir);
    });
  },
  filename(req, file, callback) {
    const extension = path.extname(file.originalname);
    const storedName = `${Date.now()}-${randomUUID()}${extension}`;
    callback(null, storedName);
  }
});

function fileFilter(req, file, callback) {
  if (allowedMimeTypeSet.has(file.mimetype)) {
    callback(null, true);
    return;
  }

  callback(new ServiceError('Tipo de arquivo nao suportado.', {
    statusCode: 415,
    code: 'UNSUPPORTED_MEDIA_TYPE'
  }));
}

const uploadSingleDocument = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSizeBytes
  }
}).single('file');

module.exports = {
  uploadSingleDocument
};