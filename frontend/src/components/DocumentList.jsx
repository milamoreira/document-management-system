import DownloadButton from './DownloadButton';

function formatFileSize(sizeInBytes) {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(1)} KB`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('pt-BR');
}

export default function DocumentList({ documents, isLoading, onDownload, downloadInProgressId }) {
  return (
    <section>
      <h2>Lista de Documentos</h2>

      {isLoading ? <p>Carregando documentos...</p> : null}

      {!isLoading && documents.length === 0 ? <p>Nenhum documento encontrado.</p> : null}

      {!isLoading && documents.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Owner</th>
              <th>Tamanho</th>
              <th>Upload</th>
              <th>Acoes</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((documentItem) => (
              <tr key={documentItem.id}>
                <td>{documentItem.originalName}</td>
                <td>{documentItem.owner}</td>
                <td>{formatFileSize(documentItem.size)}</td>
                <td>{formatDate(documentItem.uploadedAt)}</td>
                <td>
                  <DownloadButton
                    documentItem={documentItem}
                    onDownload={onDownload}
                    disabled={downloadInProgressId === documentItem.id}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
