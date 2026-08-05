const API_BASE_URL = '/api';

async function parseResponse(response) {
  if (response.ok) {
    return response;
  }

  let errorMessage = 'Falha na requisicao.';

  try {
    const payload = await response.json();
    if (payload && payload.error && payload.error.message) {
      errorMessage = payload.error.message;
    }
  } catch {
    errorMessage = 'Falha na requisicao.';
  }

  throw new Error(errorMessage);
}

export async function uploadDocument({ file, owner }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('owner', owner);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: {
      'x-owner-id': owner,
    },
    body: formData,
  });

  const safeResponse = await parseResponse(response);
  return safeResponse.json();
}

export async function listDocuments({ owner } = {}) {
  if (!owner) {
    throw new Error('Informe o owner para listar documentos.');
  }

  const query = new URLSearchParams();
  query.set('owner', owner);

  const queryString = query.toString();
  const endpoint = queryString
    ? `${API_BASE_URL}/documents?${queryString}`
    : `${API_BASE_URL}/documents`;

  const response = await fetch(endpoint, {
    headers: {
      'x-owner-id': owner,
    },
  });
  const safeResponse = await parseResponse(response);
  return safeResponse.json();
}

export async function downloadDocument({ id, originalName, owner }) {
  if (!owner) {
    throw new Error('Informe o owner para baixar documentos.');
  }

  const response = await fetch(`${API_BASE_URL}/documents/${id}/download`, {
    headers: {
      'x-owner-id': owner,
    },
  });
  const safeResponse = await parseResponse(response);
  const fileBlob = await safeResponse.blob();

  const objectUrl = URL.createObjectURL(fileBlob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = originalName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
