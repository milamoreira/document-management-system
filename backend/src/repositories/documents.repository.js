const path = require('node:path');

class DocumentsRepository {
  constructor({ storageDir }) {
    this.documents = new Map();
    this.storageDir = path.resolve(storageDir);
  }

  create(documentMetadata) {
    this.documents.set(documentMetadata.id, documentMetadata);
    return documentMetadata;
  }

  list(filters = {}) {
    const { owner } = filters;
    const allDocuments = Array.from(this.documents.values());

    if (!owner) {
      return allDocuments;
    }

    return allDocuments.filter((document) => document.owner === owner);
  }

  findById(id) {
    return this.documents.get(id) || null;
  }

  resolveStoragePath(storedName) {
    if (!storedName || typeof storedName !== 'string') {
      return null;
    }

    const normalizedStoredName = path.basename(storedName);

    if (normalizedStoredName !== storedName) {
      return null;
    }

    const resolvedPath = path.resolve(this.storageDir, normalizedStoredName);
    const relativeToStorage = path.relative(this.storageDir, resolvedPath);

    if (relativeToStorage.startsWith('..') || path.isAbsolute(relativeToStorage)) {
      return null;
    }

    return resolvedPath;
  }

  clear() {
    this.documents.clear();
  }
}

const { storageDir } = require('../config/documents.config');

const documentsRepository = new DocumentsRepository({ storageDir });

module.exports = {
  DocumentsRepository,
  documentsRepository
};