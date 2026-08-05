export default function DownloadButton({ documentItem, onDownload, disabled }) {
  return (
    <button type="button" onClick={() => onDownload(documentItem)} disabled={disabled}>
      Baixar
    </button>
  );
}
