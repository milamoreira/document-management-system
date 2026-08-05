const documentsService = require('../services/documents.service');

async function uploadDocument(req, res, next) {
  try {
    const ownerHeader = req.header('x-owner-id');
    const owner = ownerHeader && ownerHeader.trim() ? ownerHeader.trim() : 'anonymous';
    const document = documentsService.createDocument({ file: req.file, owner });
    res.status(201).json(document);
  } catch (error) {
    next(error);
  }
}

async function listDocuments(req, res, next) {
  try {
    const documents = documentsService.listDocuments();
    res.json(documents);
  } catch (error) {
    next(error);
  }
}

async function downloadDocument(req, res, next) {
  try {
    const { metadata, filePath } = documentsService.getDocumentFileById(req.params.id);
    res.download(filePath, metadata.originalName);
  } catch (error) {
    next(error);
  }
}

function handleHttpError(error, req, res, next) {
  const status = error.status || 500;

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    message: error.message || 'Erro interno do servidor',
  });
}

module.exports = {
  uploadDocument,
  listDocuments,
  downloadDocument,
  handleHttpError,
};