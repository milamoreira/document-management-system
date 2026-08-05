import { useState } from 'react';

export default function UploadComponent({ onUpload, isUploading }) {
  const [owner, setOwner] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [formError, setFormError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const sanitizedOwner = owner.trim();

    if (!selectedFile || !sanitizedOwner) {
      setFormError('Informe o owner e selecione um arquivo para upload.');
      return;
    }

    setFormError('');
    const uploaded = await onUpload({ file: selectedFile, owner: sanitizedOwner });

    if (uploaded) {
      setSelectedFile(null);
      event.currentTarget.reset();
    }
  }

  return (
    <section>
      <h2>Upload de Documento</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="owner-input">Owner</label>
        <input
          id="owner-input"
          type="text"
          name="owner"
          placeholder="Ex.: user-123"
          value={owner}
          onChange={(event) => setOwner(event.target.value)}
          disabled={isUploading}
        />

        <label htmlFor="file-input">Arquivo</label>
        <input
          id="file-input"
          type="file"
          name="file"
          onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
          disabled={isUploading}
        />

        {formError ? <p role="alert">{formError}</p> : null}

        <button type="submit" disabled={isUploading}>
          {isUploading ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}
