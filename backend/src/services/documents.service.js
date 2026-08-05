const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

class ServiceError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_SERVER_ERROR' } = {}) {
    super(message);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

class DocumentsService {
  constructor(documentsRepository) {
    this.documentsRepository = documentsRepository;
  }

  createDocument({ file, owner }) {
    if (!file || !owner) {
      throw new ServiceError('Arquivo e owner sao obrigatorios.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const documentMetadata = {
      id: `doc_${randomUUID().replace(/-/g, '').slice(0, 12)}`,
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner,
      storagePath: file.path
    };

    const savedDocument = this.documentsRepository.create(documentMetadata);
    return this.toPublicMetadata(savedDocument);
  }

  listDocuments({ owner }) {
    const documents = this.documentsRepository.list({ owner });
    return documents.map((document) => this.toPublicMetadata(document));
  }

  async getDocumentForDownload(id) {
    if (!id) {
      throw new ServiceError('Parametro id e obrigatorio.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const document = this.documentsRepository.findById(id);

    if (!document) {
      throw new ServiceError('Documento nao encontrado.', {
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }

    try {
      await fs.access(document.storagePath);
    } catch {
      throw new ServiceError('Documento nao encontrado.', {
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }

    return document;
  }

  toPublicMetadata(document) {
    return {
      id: document.id,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      uploadedAt: document.uploadedAt,
      owner: document.owner
    };
  }
}

module.exports = {
  DocumentsService,
  ServiceError
};