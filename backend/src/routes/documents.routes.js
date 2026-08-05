const express = require('express');

const { documentsRepository } = require('../repositories/documents.repository');
const { DocumentsService } = require('../services/documents.service');
const { DocumentsController } = require('../controllers/documents.controller');
const { uploadSingleDocument } = require('../infrastructure/upload.middleware');

const router = express.Router();

const documentsService = new DocumentsService(documentsRepository);
const documentsController = new DocumentsController(documentsService);

router.post('/upload', uploadSingleDocument, (req, res, next) => documentsController.upload(req, res, next));
router.get('/documents', (req, res, next) => documentsController.list(req, res, next));
router.get('/documents/:id/download', (req, res, next) => documentsController.download(req, res, next));

module.exports = router;