import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { verify } from "../services/api";
import type {
  VerificationInput,
  VerificationType,
} from "../types/verification";
export function useVerification(type: VerificationType) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(input: VerificationInput) {
    if (controller.current && !controller.current.signal.aborted) return;
    const current = new AbortController();
    controller.current = current;
    setLoading(true);
    setError("");
    try {
      const result = await verify(type, input, current.signal);
      if (!current.signal.aborted)
        navigate("/resultado", { state: { result } });
    } catch (e) {
      if (!current.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "Não foi possível concluir a consulta.",
        );
    } finally {
      if (!current.signal.aborted) {
        setLoading(false);
        controller.current = null;
      }
    }
  }
  return { loading, error, setError, submit };
}
