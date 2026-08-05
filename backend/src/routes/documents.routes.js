const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');

const { documentsRepository } = require('../repositories/documents.repository');
const { DocumentsService } = require('../services/documents.service');
const { DocumentsController } = require('../controllers/documents.controller');

const router = express.Router();

const defaultStorageDir = path.resolve(__dirname, '../../storage');
const configuredStorageDir = process.env.STORAGE_DIR
  ? path.resolve(process.cwd(), process.env.STORAGE_DIR)
  : defaultStorageDir;

const maxFileSizeBytes = Number(process.env.MAX_FILE_SIZE_BYTES || 10 * 1024 * 1024);

const storage = multer.diskStorage({
  destination(req, file, callback) {
    fs.mkdir(configuredStorageDir, { recursive: true }, (error) => {
      callback(error, configuredStorageDir);
    });
  },
  filename(req, file, callback) {
    const extension = path.extname(file.originalname);
    const storedName = `${Date.now()}-${randomUUID()}${extension}`;
    callback(null, storedName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: maxFileSizeBytes
  }
});

const documentsService = new DocumentsService(documentsRepository);
const documentsController = new DocumentsController(documentsService);

router.post('/upload', upload.single('file'), (req, res, next) => documentsController.upload(req, res, next));
router.get('/documents', (req, res, next) => documentsController.list(req, res, next));
router.get('/documents/:id/download', (req, res, next) => documentsController.download(req, res, next));

module.exports = router;