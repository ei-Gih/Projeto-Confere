import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Clipboard, LockKeyhole } from "lucide-react";

import { verifications } from "../../data/verifications";
import { LAB_MODE, usesRealVerification } from "../../config";
import { useVerification } from "../../hooks/useVerification";
import { isUnavailableQuery } from "../../services/api";
import {
  cnpjMask,
  phoneMask,
  pixKind,
  validateInput,
} from "../../utils/validation";
import { FileUpload } from "../ui/FileUpload";
import { QRScanner } from "./QRScanner";
import { LoadingAnalysis } from "./LoadingAnalysis";
import type { VerificationType } from "../../types/verification";
export function VerificationForm({ type }: { type: VerificationType }) {
  const definition = verifications.find((v) => v.type === type)!;
  const Icon = definition.icon;
  const [value, setValue] = useState("");
  const [file, setFile] = useState<File>();
  const [method, setMethod] = useState(
    type === "empresa" ? "cnpj" : type === "telefone" ? "+55" : "colar",
  );
  const [reading, setReading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState("");
  // Campo opcional: nome informado (CNPJ) ou empresa que deveria receber (Pix).
  const [extraText, setExtraText] = useState("");
  const { loading, error, setError, submit } = useVerification(type);
  const inputRef = useRef<HTMLInputElement>(null);
  const decodeId = useRef(0);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  useEffect(
    () => () => {
      decodeId.current++;
    },
    [],
  );
  function changeMethod(next: string) {
    decodeId.current++;
    setReading(false);
    setMethod(next);
    setValue("");
    setFile(undefined);
    setError("");
    setConfirmed(false);
    setNotice("");
    setExtraText("");
  }
  async function paste() {
    try {
      setValue((await navigator.clipboard.readText()).slice(0, 10000));
      setNotice("Conteúdo colado. Confira antes de continuar.");
      setError("");
    } catch {
      setError(
        "Não foi possível acessar a área de transferência. Cole manualmente no campo.",
      );
    }
    inputRef.current?.focus();
  }
  async function readImage(next?: File) {
    setFile(next);
    setValue("");
    setConfirmed(false);
    const id = ++decodeId.current;
    setReading(false);
    if (!next) return;
    setReading(true);
    const url = URL.createObjectURL(next);
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      const result = await new BrowserQRCodeReader().decodeFromImageUrl(url);
      if (id === decodeId.current) {
        setValue(result.getText());
        setError("");
      }
    } catch {
      if (id === decodeId.current)
        setError(
          "Nenhum QR Code legível foi encontrado. Tente uma imagem mais nítida ou cole o código.",
        );
    } finally {
      URL.revokeObjectURL(url);
      if (id === decodeId.current) setReading(false);
    }
  }
  const qrMethod = type === "pix" && method !== "colar";
  const unavailable = isUnavailableQuery(type, method);
  const unavailableDetail =
    type === "documento"
      ? "Hoje só validamos o tipo e o tamanho do arquivo. Não analisamos o conteúdo nem consultamos fontes. A análise de documentos ainda não está integrada."
      : "A busca por nome ainda não tem fonte real integrada. Para uma consulta cadastral, use o CNPJ. A busca por nome depende de uma fonte oficial a definir.";
  const label =
    type === "empresa"
      ? method === "cnpj"
        ? "CNPJ"
        : "Nome da empresa"
      : definition.label;
  const placeholder =
    type === "empresa" && method === "cnpj"
      ? "00.000.000/0000-00"
      : definition.placeholder;
  const action =
    type === "documento"
      ? "Verificar documento"
      : type === "empresa"
        ? "Consultar empresa"
        : type === "autenticidade"
          ? "Verificar autenticidade"
          : "Verificar agora";
  return (
    <div className="verification-page container">
      <div className="verification-wrap">
        <Link to="/" className="back-link">
          <ChevronLeft size={18} /> Voltar ao início
        </Link>
        <section className="form-card">
          <div className="form-heading">
            <span className="icon-tile large">
              <Icon size={28} />
            </span>
            <h1>{definition.title}</h1>
            <p>{definition.description}</p>
          </div>
          {loading ? (
            <LoadingAnalysis
              demonstrative={!usesRealVerification(type, method)}
            />
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const problem = validateInput(type, value, method, file);
                if (problem) {
                  setError(problem);
                  return;
                }
                if (qrMethod && !confirmed) {
                  setError(
                    "Confirme o conteúdo lido do QR Code antes de continuar.",
                  );
                  return;
                }
                const extra: Record<string, string> = {};
                if (type === "empresa" && method === "cnpj" && extraText.trim())
                  extra.nome = extraText.trim();
                if (type === "pix" && LAB_MODE && extraText.trim())
                  extra.empresa = extraText.trim();
                void submit({ value, method, file, extra });
              }}
            >
              {type === "empresa" && (
                <div
                  className="tabs"
                  role="group"
                  aria-label="Forma de pesquisa"
                >
                  {[
                    ["nome", "Nome da empresa"],
                    ["cnpj", "CNPJ"],
                  ].map(([key, name]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={method === key}
                      onClick={() => changeMethod(key)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {type === "pix" && (
                <div
                  className="tabs"
                  role="group"
                  aria-label="Método de entrada"
                >
                  {[
                    ["colar", "Copia e cola"],
                    ["camera", "Câmera"],
                    ["imagem", "Enviar imagem"],
                  ].map(([key, name]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={method === key}
                      onClick={() => changeMethod(key)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {unavailable && (
                <div className="unavailable-panel" role="note">
                  <strong>Consulta real indisponível</strong>
                  <p>{unavailableDetail}</p>
                </div>
              )}
              {type === "documento" ? (
                <FileUpload file={file} onChange={setFile} onError={setError} />
              ) : (
                <>
                  {type === "pix" && method === "camera" && (
                    <QRScanner
                      onRead={(text) => {
                        setValue(text);
                        setConfirmed(false);
                        setError("");
                      }}
                    />
                  )}
                  {type === "pix" && method === "imagem" && (
                    <FileUpload
                      file={file}
                      onChange={(next) => void readImage(next)}
                      imageOnly
                      onError={setError}
                    />
                  )}
                  {reading && <p role="status">Lendo o QR Code da imagem…</p>}
                  {(!qrMethod || value) && (
                    <div className="field">
                      <label htmlFor="verification-input">
                        {qrMethod ? "Conteúdo identificado no QR Code" : label}
                      </label>
                      <div className="input-row">
                        {type === "telefone" && (
                          <>
                            <label className="sr-only" htmlFor="country">
                              Código do país
                            </label>
                            <select
                              id="country"
                              value={method}
                              onChange={(e) => changeMethod(e.target.value)}
                            >
                              <option value="+55">BR +55</option>
                              <option value="+351">PT +351</option>
                              <option value="+1">EUA +1</option>
                              <option value="+54">AR +54</option>
                            </select>
                          </>
                        )}
                        {type === "mensagem" ? (
                          <textarea
                            id="verification-input"
                            rows={7}
                            maxLength={10000}
                            value={value}
                            placeholder={placeholder}
                            aria-invalid={!!error}
                            aria-describedby={`field-help ${error ? "form-error" : ""}`}
                            onChange={(e) => {
                              setValue(e.target.value);
                              setError("");
                            }}
                          />
                        ) : (
                          <input
                            ref={inputRef}
                            id="verification-input"
                            type={
                              type === "telefone"
                                ? "tel"
                                : type === "link"
                                  ? "url"
                                  : "text"
                            }
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={10000}
                            value={value}
                            readOnly={qrMethod}
                            placeholder={placeholder}
                            aria-invalid={!!error}
                            aria-describedby={`field-help ${error ? "form-error" : ""}`}
                            onChange={(e) => {
                              setError("");
                              setValue(
                                type === "telefone" && method === "+55"
                                  ? phoneMask(e.target.value)
                                  : type === "empresa" && method === "cnpj"
                                    ? cnpjMask(e.target.value)
                                    : e.target.value,
                              );
                            }}
                          />
                        )}
                      </div>
                      <div className="field-tools">
                        {["link", "mensagem", "pix", "autenticidade"].includes(
                          type,
                        ) &&
                          !qrMethod && (
                            <button
                              className="text-button"
                              type="button"
                              onClick={() => void paste()}
                            >
                              <Clipboard size={16} /> Colar{" "}
                              {type === "mensagem" ? "mensagem" : "conteúdo"}
                            </button>
                          )}
                        {type === "mensagem" && (
                          <small>
                            {value.length.toLocaleString("pt-BR")} / 10.000
                            caracteres
                          </small>
                        )}
                      </div>
                    </div>
                  )}
                  {type === "pix" && value && (
                    <p className="input-hint">
                      {pixKind(value)}. A identificação do formato não comprova
                      autenticidade.
                    </p>
                  )}
                  {qrMethod && value && (
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => setConfirmed(e.target.checked)}
                      />{" "}
                      Conferi o conteúdo lido e desejo continuar.
                    </label>
                  )}
                </>
              )}
              {((type === "empresa" && method === "cnpj") ||
                (type === "pix" && LAB_MODE)) &&
                (!qrMethod || value) && (
                  <div className="field">
                    <label htmlFor="extra-input">
                      {type === "pix"
                        ? "Empresa que deveria receber (opcional)"
                        : "Nome informado (opcional)"}
                    </label>
                    <input
                      id="extra-input"
                      type="text"
                      maxLength={150}
                      value={extraText}
                      placeholder={
                        type === "pix"
                          ? "Empresa que deveria receber (opcional)"
                          : "Nome como foi apresentado a você"
                      }
                      aria-describedby="extra-help"
                      onChange={(e) => setExtraText(e.target.value)}
                    />
                    <small id="extra-help" className="field-help">
                      {type === "pix"
                        ? "Se souber quem deveria receber, compare com a chave."
                        : "Se informado, comparamos com o cadastro da empresa."}
                    </small>
                  </div>
                )}
              <p id="field-help" className="field-help">
                {definition.help}
              </p>
              {notice && (
                <p className="input-hint" role="status">
                  {notice}
                </p>
              )}
              {error && (
                <p
                  id="form-error"
                  ref={errorRef}
                  tabIndex={-1}
                  className="error"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="button primary full"
                disabled={reading || loading || unavailable}
              >
                {action}
              </button>
              {unavailable ? null : !usesRealVerification(type, method) ? (
                <p className="demo-note">
                  Modo demonstrativo: nenhuma API está habilitada. O resultado é
                  um exemplo fictício, sem análise real.
                </p>
              ) : (
                <p className="demo-note">
                  {type === "link"
                    ? "O servidor compara o endereço com uma lista de exemplos e procura sinais de imitação. Para sites terminados em .br, consulta dados públicos do Registro.br. Isso não confirma que o site seja seguro."
                    : type === "pix"
                      ? "O servidor do Confere confere só o formato do código Pix, sem consultar bancos. Não confirma o recebedor."
                      : type === "telefone"
                        ? "O servidor do Confere confere só o formato e o DDD, pela lista pública da Anatel, sem consultar operadoras."
                        : type === "mensagem"
                          ? "O texto é analisado no servidor do Confere e não é repassado a outros serviços. Só sites terminados em .br são consultados no Registro.br."
                          : type === "autenticidade"
                            ? "Códigos do Confere são conferidos pela assinatura digital no servidor. Para sites ou e-mails, consultamos registros públicos de segurança do endereço."
                            : "O CNPJ será enviado à BrasilAPI para consulta cadastral."}
                </p>
              )}
            </form>
          )}
        </section>
        <p className="privacy-note">
          <LockKeyhole size={16} /> Não informe senhas ou dados bancários.
        </p>
      </div>
    </div>
  );
}
