import { useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";
import { Camera } from "lucide-react";
export function QRScanner({ onRead }: { onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const controls = useRef<IScannerControls | null>(null);
  const session = useRef(0);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");
  const callback = useRef(onRead);
  callback.current = onRead;
  function stop() {
    session.current++;
    controls.current?.stop();
    controls.current = null;
    const stream = video.current?.srcObject;
    if (stream instanceof MediaStream)
      stream.getTracks().forEach((t) => t.stop());
    if (video.current) video.current.srcObject = null;
    setActive(false);
  }
  useEffect(
    () => () => {
      session.current++;
      controls.current?.stop();
      const stream = video.current?.srcObject;
      if (stream instanceof MediaStream)
        stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function start() {
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices) {
      setError(
        "A câmera precisa de HTTPS e de um dispositivo compatível. Use a aba Enviar imagem.",
      );
      return;
    }
    setActive(true);
    const id = ++session.current;
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (id !== session.current) return;
      const reader = new BrowserQRCodeReader();
      const c = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        video.current!,
        (result, _error, scanner) => {
          if (id !== session.current) {
            scanner.stop();
            return;
          }
          if (result) {
            scanner.stop();
            callback.current(result.getText());
            stop();
          }
        },
      );
      if (id !== session.current) c.stop();
      else controls.current = c;
    } catch {
      if (id === session.current) {
        setError(
          "Não foi possível acessar a câmera. Confira a permissão ou use Enviar imagem.",
        );
        stop();
      }
    }
  }
  return (
    <div className="scanner">
      <div className={`camera-preview ${active ? "is-active" : ""}`}>
        <video
          ref={video}
          muted
          playsInline
          aria-label="Visualização da câmera"
        />
        {active ? <div className="scan-frame" /> : <Camera size={44} />}
      </div>
      <p>Posicione o QR Code dentro da moldura.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="button secondary"
        onClick={() => (active ? stop() : void start())}
      >
        {active ? "Cancelar leitura" : "Ativar câmera"}
      </button>
    </div>
  );
}
