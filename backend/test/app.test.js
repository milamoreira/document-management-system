const path = require('node:path');
const fs = require('node:fs/promises');
const assert = require('node:assert');

const {
  test,
  before,
  beforeEach,
  after
} = require('node:test');

process.env.STORAGE_DIR = path.resolve(__dirname, '../storage-test');

const app = require('../src/app');
const { storageDir } = require('../src/config/documents.config');
const { documentsRepository } = require('../src/repositories/documents.repository');

let server;
let baseUrl;

async function createUploadFormData({
  content = 'conteudo de teste',
  fileName = 'teste.txt',
  mimeType = 'text/plain',
  owner
} = {}) {
  const formData = new FormData();
  formData.append('file', new Blob([content], { type: mimeType }), fileName);

  if (owner !== undefined) {
    formData.append('owner', owner);
  }

  return formData;
}

async function uploadDocument({ owner, mimeType = 'text/plain', fileName = 'teste.txt' } = {}) {
  const formData = await createUploadFormData({ owner, mimeType, fileName });
  const headers = owner ? { 'x-owner-id': owner } : undefined;

  return fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers,
    body: formData
  });
}

before(async () => {
  await fs.rm(storageDir, { recursive: true, force: true });
  await fs.mkdir(storageDir, { recursive: true });

  server = app.listen(0);
  await new Promise((resolve) => {
    server.once('listening', resolve);
  });

  const serverAddress = server.address();
  baseUrl = `http://127.0.0.1:${serverAddress.port}`;
});

beforeEach(async () => {
  documentsRepository.clear();
  await fs.rm(storageDir, { recursive: true, force: true });
  await fs.mkdir(storageDir, { recursive: true });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
    });
  }

  await fs.rm(storageDir, { recursive: true, force: true });
});

// Teste de fumaça do seed: garante que o app Express foi exportado.
// Novos testes serão adicionados durante os Steps 2, 6 e 7 com auxílio do Copilot.
test('o app backend é exportado', () => {
  assert.ok(app, 'o app deve estar definido');
  assert.strictEqual(typeof app, 'function', 'o app Express deve ser uma função');
});

test('GET /health retorna status ok', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.strictEqual(response.status, 200);

  const payload = await response.json();
  assert.deepStrictEqual(payload, { status: 'ok' });
});

test('POST /upload seguido de GET /documents no mesmo owner funciona', async () => {
  const uploadResponse = await uploadDocument({ owner: 'user-123' });
  assert.strictEqual(uploadResponse.status, 201);

  const createdDocument = await uploadResponse.json();
  assert.ok(createdDocument.id);
  assert.strictEqual(createdDocument.owner, 'user-123');

  const listResponse = await fetch(`${baseUrl}/documents`, {
    headers: {
      'x-owner-id': 'user-123'
    }
  });

  assert.strictEqual(listResponse.status, 200);
  const documents = await listResponse.json();

  assert.strictEqual(documents.length, 1);
  assert.strictEqual(documents[0].id, createdDocument.id);
  assert.strictEqual(documents[0].owner, 'user-123');
});

test('GET /documents sem owner retorna erro de validacao', async () => {
  const response = await fetch(`${baseUrl}/documents`);
  assert.strictEqual(response.status, 400);

  const payload = await response.json();
  assert.strictEqual(payload.error.code, 'VALIDATION_ERROR');
});

test('download de documento por owner diferente retorna 404', async () => {
  const uploadResponse = await uploadDocument({ owner: 'owner-a' });
  const createdDocument = await uploadResponse.json();

  const downloadResponse = await fetch(`${baseUrl}/documents/${createdDocument.id}/download`, {
    headers: {
      'x-owner-id': 'owner-b'
    }
  });

  assert.strictEqual(downloadResponse.status, 404);
  const payload = await downloadResponse.json();
  assert.strictEqual(payload.error.code, 'DOCUMENT_NOT_FOUND');
});

test('upload sem owner remove arquivo temporario e retorna 400', async () => {
  const response = await uploadDocument();
  assert.strictEqual(response.status, 400);

  const filesInStorage = await fs.readdir(storageDir);
  assert.strictEqual(filesInStorage.length, 0);
});

test('upload com mime nao permitido retorna 415', async () => {
  const response = await uploadDocument({
    owner: 'user-123',
    mimeType: 'application/x-msdownload',
    fileName: 'arquivo.exe'
  });

  assert.strictEqual(response.status, 415);
  const payload = await response.json();
  assert.strictEqual(payload.error.code, 'UNSUPPORTED_MEDIA_TYPE');
});

test('download bloqueia metadado com storedName inseguro', async () => {
  const uploadResponse = await uploadDocument({ owner: 'user-123' });
  const createdDocument = await uploadResponse.json();

  const documentMetadata = documentsRepository.findById(createdDocument.id);
  documentMetadata.storedName = '../app.js';

  const downloadResponse = await fetch(`${baseUrl}/documents/${createdDocument.id}/download`, {
    headers: {
      'x-owner-id': 'user-123'
    }
  });

  assert.strictEqual(downloadResponse.status, 404);
  const payload = await downloadResponse.json();
  assert.strictEqual(payload.error.code, 'DOCUMENT_NOT_FOUND');
});
