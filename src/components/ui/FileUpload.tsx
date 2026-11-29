import { useEffect, useRef, useState } from "react";
import { Upload, FileText, X } from "lucide-react";
import { MAX_UPLOAD_BYTES } from "../../config";
import { validateFile } from "../../utils/validation";
export function FileUpload({
  file,
  onChange,
  imageOnly = false,
  onError,
}: {
  file?: File;
  onChange: (file?: File) => void;
  imageOnly?: boolean;
  onError: (error: string) => void;
}) {
  const [preview, setPreview] = useState("");
  const [drag, setDrag] = useState(false);
  const [validating, setValidating] = useState(false);
  const request = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file || !/\.(png|jpe?g)$/i.test(file.name)) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  async function select(next?: File) {
    if (!next) return;
    const id = ++request.current;
    setValidating(true);
    try {
      const error = await validateFile(next, imageOnly);
      if (id !== request.current) return;
      onError(error);
      if (!error) onChange(next);
    } catch {
      if (id === request.current)
        onError("Não foi possível ler o arquivo. Tente outro arquivo.");
    } finally {
      if (id === request.current) setValidating(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div>
      <input
        ref={input}
        className="sr-only"
        type="file"
        tabIndex={-1}
        aria-label={imageOnly ? "Selecionar imagem" : "Selecionar documento"}
        accept={imageOnly ? ".jpg,.jpeg,.png" : ".pdf,.jpg,.jpeg,.png"}
        onChange={(e) => void select(e.target.files?.[0])}
      />
      <div
        className={`upload-zone ${drag ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void select(e.dataTransfer.files[0]);
        }}
      >
        {preview ? (
          <img
            src={preview}
            alt="Pré-visualização da imagem selecionada"
            className="file-preview"
          />
        ) : (
          <span className="icon-tile">
            <Upload size={28} />
          </span>
        )}
        <h2>
          {file
            ? "Arquivo selecionado"
            : imageOnly
              ? "Selecione a imagem do QR Code"
              : "Selecione o documento"}
        </h2>
        <p>
          {file
            ? "Você pode remover ou substituir este arquivo."
            : "Arraste e solte aqui ou escolha no seu dispositivo."}
        </p>
        <button
          type="button"
          className="button secondary"
          disabled={validating}
          onClick={() => input.current?.click()}
        >
          {validating
            ? "Validando arquivo…"
            : file
              ? "Substituir arquivo"
              : imageOnly
                ? "Procurar imagem"
                : "Procurar arquivo"}
        </button>
        <small>
          {imageOnly ? "JPG e PNG" : "PDF, JPG e PNG"} · Até{" "}
          {MAX_UPLOAD_BYTES / 1024 / 1024} MB
        </small>
      </div>
      {file && (
        <div className="file-info">
          <FileText aria-hidden="true" />
          <div>
            <strong>{file.name}</strong>
            <small>
              {file.name.split(".").pop()?.toUpperCase()} ·{" "}
              {(file.size / 1024).toFixed(1)} KB
            </small>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Remover arquivo"
            onClick={() => {
              request.current++;
              onChange(undefined);
              onError("");
            }}
          >
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
