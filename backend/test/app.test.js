const fs = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const documentRepository = require('../src/repositories/document.repository');

let server;
let baseUrl;

const storageDirectory = path.resolve(__dirname, '../storage');

async function clearStorageDirectory() {
  await fs.mkdir(storageDirectory, { recursive: true });
  const files = await fs.readdir(storageDirectory);
  await Promise.all(
    files
      .filter((fileName) => fileName !== '.gitkeep')
      .map((fileName) => fs.unlink(path.join(storageDirectory, fileName))),
  );
}

before(async () => {
  server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(async () => {
  documentRepository.clear();
  await clearStorageDirectory();
});

after(async () => {
  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
    });
  }
});

// Teste de fumaça do seed: garante que o app Express foi exportado.
// Novos testes serão adicionados durante os Steps 2, 6 e 7 com auxílio do Copilot.
test('o app backend é exportado', () => {
  assert.ok(app, 'o app deve estar definido');
  assert.strictEqual(typeof app, 'function', 'o app Express deve ser uma função');
});

test('POST /upload cria um documento com metadados', async () => {
  const formData = new FormData();
  formData.append('file', new Blob(['conteudo do arquivo']), 'sample.txt');

  const response = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers: {
      'x-owner-id': 'user-1',
    },
    body: formData,
  });

  assert.strictEqual(response.status, 201);

  const body = await response.json();
  assert.ok(body.id);
  assert.strictEqual(body.originalName, 'sample.txt');
  assert.strictEqual(body.owner, 'user-1');
  assert.strictEqual(body.size, 'conteudo do arquivo'.length);
  assert.ok(body.uploadedAt);
});

test('GET /documents lista documentos enviados', async () => {
  const uploadFormData = new FormData();
  uploadFormData.append('file', new Blob(['documento 1']), 'doc-1.txt');

  const uploadResponse = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    body: uploadFormData,
  });
  assert.strictEqual(uploadResponse.status, 201);

  const listResponse = await fetch(`${baseUrl}/documents`);
  assert.strictEqual(listResponse.status, 200);

  const documents = await listResponse.json();
  assert.strictEqual(Array.isArray(documents), true);
  assert.strictEqual(documents.length, 1);
  assert.strictEqual(documents[0].originalName, 'doc-1.txt');
  assert.strictEqual(documents[0].owner, 'anonymous');
});

test('GET /documents/:id/download retorna arquivo enviado', async () => {
  const formData = new FormData();
  formData.append('file', new Blob(['arquivo para download']), 'download.txt');

  const uploadResponse = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    body: formData,
  });
  assert.strictEqual(uploadResponse.status, 201);

  const uploadedDocument = await uploadResponse.json();

  const downloadResponse = await fetch(`${baseUrl}/documents/${uploadedDocument.id}/download`);
  assert.strictEqual(downloadResponse.status, 200);

  const contentDisposition = downloadResponse.headers.get('content-disposition');
  assert.ok(contentDisposition.includes('download.txt'));

  const downloadedContent = Buffer.from(await downloadResponse.arrayBuffer()).toString('utf8');
  assert.strictEqual(downloadedContent, 'arquivo para download');
});
