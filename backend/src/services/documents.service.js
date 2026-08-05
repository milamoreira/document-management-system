const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const documentRepository = require('../repositories/document.repository');

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function toPublicDocumentMetadata(documentMetadata) {
  return {
    id: documentMetadata.id,
    originalName: documentMetadata.originalName,
    size: documentMetadata.size,
    uploadedAt: documentMetadata.uploadedAt,
    owner: documentMetadata.owner,
  };
}

function createDocument({ file, owner }) {
  if (!file) {
    throw createHttpError(400, 'Arquivo e obrigatorio para upload');
  }

  const documentMetadata = {
    id: randomUUID(),
    originalName: file.originalname,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    owner,
    filePath: file.path,
  };

  documentRepository.save(documentMetadata);
  return toPublicDocumentMetadata(documentMetadata);
}

function listDocuments() {
  return documentRepository.findAll().map(toPublicDocumentMetadata);
}

function getDocumentFileById(id) {
  const document = documentRepository.findById(id);

  if (!document) {
    throw createHttpError(404, 'Documento nao encontrado');
  }

  if (!fs.existsSync(document.filePath)) {
    throw createHttpError(404, 'Arquivo do documento nao encontrado');
  }

  return {
    metadata: toPublicDocumentMetadata(document),
    filePath: document.filePath,
  };
}

module.exports = {
  createDocument,
  listDocuments,
  getDocumentFileById,
};