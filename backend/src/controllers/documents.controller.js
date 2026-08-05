class DocumentsController {
  constructor(documentsService) {
    this.documentsService = documentsService;
  }

  async upload(req, res, next) {
    try {
      const ownerHeader = req.get('x-owner-id');
      const ownerBody = req.body && req.body.owner;
      const owner = String(ownerHeader || ownerBody || '').trim();

      const createdDocument = this.documentsService.createDocument({
        file: req.file,
        owner
      });

      return res.status(201).json(createdDocument);
    } catch (error) {
      return next(error);
    }
  }

  async list(req, res, next) {
    try {
      const owner = req.query && req.query.owner ? String(req.query.owner).trim() : undefined;
      const documents = this.documentsService.listDocuments({ owner });
      return res.status(200).json(documents);
    } catch (error) {
      return next(error);
    }
  }

  async download(req, res, next) {
    try {
      const { id } = req.params;
      const document = await this.documentsService.getDocumentForDownload(id);

      res.type(document.mimeType);
      return res.download(document.storagePath, document.originalName);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = {
  DocumentsController
};