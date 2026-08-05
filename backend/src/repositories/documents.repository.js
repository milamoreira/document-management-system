class DocumentsRepository {
  constructor() {
    this.documents = new Map();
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
}

const documentsRepository = new DocumentsRepository();

module.exports = {
  DocumentsRepository,
  documentsRepository
};