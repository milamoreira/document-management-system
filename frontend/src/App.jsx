import { useCallback, useEffect, useState } from 'react';
import DocumentList from './components/DocumentList';
import UploadComponent from './components/UploadComponent';
import { downloadDocument, listDocuments, uploadDocument } from './services/documentsApi';

const layoutStyles = {
  fontFamily: 'system-ui, sans-serif',
  maxWidth: '980px',
  margin: '0 auto',
  padding: '2rem 1rem 3rem',
  display: 'grid',
  gap: '1.5rem',
};

const panelStyles = {
  border: '1px solid #d9d9d9',
  borderRadius: '10px',
  padding: '1rem',
  backgroundColor: '#fff',
};

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [owner, setOwner] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadInProgressId, setDownloadInProgressId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadDocuments = useCallback(async (ownerInput = owner) => {
    const scopedOwner = String(ownerInput || '').trim();

    if (!scopedOwner) {
      setDocuments([]);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const data = await listDocuments({ owner: scopedOwner });
      setDocuments(data);
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel carregar os documentos.');
    } finally {
      setIsLoading(false);
    }
  }, [owner]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  async function handleUpload({ file, owner }) {
    const scopedOwner = String(owner || '').trim();

    setIsUploading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const createdDocument = await uploadDocument({ file, owner: scopedOwner });
      setOwner(scopedOwner);
      setSuccessMessage(`Upload concluido: ${createdDocument.originalName}`);
      await loadDocuments(scopedOwner);
      return true;
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel enviar o arquivo.');
      return false;
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDownload(documentItem) {
    const scopedOwner = String(owner || '').trim();

    if (!scopedOwner) {
      setErrorMessage('Informe o owner para baixar documentos.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setDownloadInProgressId(documentItem.id);

    try {
      await downloadDocument({
        id: documentItem.id,
        originalName: documentItem.originalName,
        owner: scopedOwner,
      });

      setSuccessMessage(`Download iniciado: ${documentItem.originalName}`);
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel baixar o documento.');
    } finally {
      setDownloadInProgressId(null);
    }
  }

  return (
    <main style={layoutStyles}>
      <header>
        <h1>Document Management System</h1>
        <p>Envie, liste e baixe documentos pela API local.</p>
      </header>

      {errorMessage ? <p role="alert">Erro: {errorMessage}</p> : null}
      {successMessage ? <p>{successMessage}</p> : null}

      <div style={panelStyles}>
        <UploadComponent
          onUpload={handleUpload}
          isUploading={isUploading}
          owner={owner}
          onOwnerChange={setOwner}
        />
      </div>

      <div style={panelStyles}>
        <button type="button" onClick={() => loadDocuments()} disabled={isLoading || !owner.trim()}>
          {isLoading ? 'Atualizando...' : 'Atualizar lista'}
        </button>
        {!owner.trim() ? <p>Informe o owner para carregar a lista.</p> : null}
      </div>

      <div style={panelStyles}>
        <DocumentList
          documents={documents}
          isLoading={isLoading}
          onDownload={handleDownload}
          downloadInProgressId={downloadInProgressId}
        />
      </div>
    </main>
  );
}
