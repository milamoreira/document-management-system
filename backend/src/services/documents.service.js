const fs = require('node:fs/promises');
const path = require('node:path');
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

  async createDocument({ file, owner }) {
    if (!file || !owner) {
      await this.safeDeleteFile(file && file.path);

      throw new ServiceError('Arquivo e owner sao obrigatorios.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const safeOriginalName = this.sanitizeDownloadName(file.originalname);

    const documentMetadata = {
      id: `doc_${randomUUID().replace(/-/g, '').slice(0, 12)}`,
      originalName: safeOriginalName,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner
    };

    try {
      const savedDocument = this.documentsRepository.create(documentMetadata);
      return this.toPublicMetadata(savedDocument);
    } catch (error) {
      await this.safeDeleteFile(file.path);
      throw error;
    }
  }

  listDocuments({ owner }) {
    if (!owner) {
      throw new ServiceError('Owner e obrigatorio.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const documents = this.documentsRepository.list({ owner });
    return documents.map((document) => this.toPublicMetadata(document));
  }

  async getDocumentForDownload({ id, owner }) {
    if (!id) {
      throw new ServiceError('Parametro id e obrigatorio.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    if (!owner) {
      throw new ServiceError('Owner e obrigatorio.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const document = this.documentsRepository.findById(id);

    if (!document || document.owner !== owner) {
      throw new ServiceError('Documento nao encontrado.', {
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }

    const storagePath = this.documentsRepository.resolveStoragePath(document.storedName);

    if (!storagePath) {
      throw new ServiceError('Documento nao encontrado.', {
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }

    try {
      await fs.access(storagePath);
    } catch {
      throw new ServiceError('Documento nao encontrado.', {
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND'
      });
    }

    return {
      ...document,
      storagePath,
      originalName: this.sanitizeDownloadName(document.originalName)
    };
  }

  sanitizeDownloadName(fileName) {
    const fileNameAsText = String(fileName || '').replace(/[\u0000-\u001f\u007f]/g, '');
    const baseName = path.basename(fileNameAsText).replace(/[\\/]/g, '_').trim();

    if (!baseName) {
      return 'documento';
    }

    return baseName.slice(0, 120);
  }

  async safeDeleteFile(filePath) {
    if (!filePath) {
      return;
    }

    try {
      await fs.unlink(filePath);
    } catch {
      // Ignora cleanup para nao mascarar erro principal de validacao.
    }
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