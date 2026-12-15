import { useState } from "react";
import { EVIDENCE_METHODS } from "../constants";
import Modal from "./Modal";

// O que: janela de "Cheguei": o vigilante escolhe como comprova a chegada (foto, papel ou vídeo).
// Quando o cliente tem checklist de vídeos (ex.: um prédio com várias câmeras a conferir), a janela mostra os vídeos para marcar um a um — e a chegada só confirma com TODOS marcados.
export default function ArrivalModal({ client, onConfirm, onClose }) {
  // O que: clientes com lista "videos" têm checklist obrigatório; o método vira "Vídeo" fixo.
  const temChecklist = Array.isArray(client.videos) && client.videos.length > 0;

  // O que: comprovante escolhido (null = nenhum ainda). Nos locais com checklist, já nasce "Vídeo".
  const [method, setMethod] = useState(temChecklist ? "Vídeo" : null);
  // O que: nome do arquivo selecionado ("" = nenhum). Por quê: fica registrado na chegada, sem enviar o arquivo a nenhum servidor.
  const [fileName, setFileName] = useState("");
  // O que: vídeos já gravados nesta passagem (rótulos marcados no checklist).
  const [videosFeitos, setVideosFeitos] = useState([]);

  // O que: dados do método escolhido (ou undefined). Conceito: valor derivado com .find.
  const selected = EVIDENCE_METHODS.find((item) => item.name === method);
  // O que: Foto e Vídeo exigem arquivo; Papel não. Com checklist, o arquivo individual não é ped.
  const needsFile = Boolean(selected?.accept) && !temChecklist;
  // O que: com checklist, só libera quando TODOS os vídeos estiverem marcados.
  const canConfirm = temChecklist
    ? videosFeitos.length === client.videos.length
    : selected !== undefined && (!needsFile || fileName !== "");

  // O que: ao trocar de método, limpa o arquivo anterior. Por quê: uma foto não pode "valer" como vídeo.
  const handleSelectMethod = (name) => {
    setMethod(name);
    setFileName("");
  };

  // O que: guarda o nome do arquivo escolhido (ou "" se cancelou).
  const handleFileChange = (event) => setFileName(event.target.files[0]?.name ?? "");

  // O que: marca/desmarca um vídeo do checklist. Por quê: a conferência fica visível antes de confirmar.
  const toggleVideo = (label) =>
    setVideosFeitos((current) => (current.includes(label) ? current.filter((item) => item !== label) : [...current, label]));

  // O que: confirma a chegada (o App registra a visita; o cronômetro da próxima volta só começa ao encerrar a passagem) e fecha a janela.
  const handleConfirm = () => {
    onConfirm(client, temChecklist ? "Vídeo" : method, fileName, temChecklist ? videosFeitos : []);
    onClose();
  };

  return (
    <Modal title={`Registrar chegada — ${client.name}`} onClose={onClose}>
      {!temChecklist && <p className="muted">Escolha como a chegada será comprovada.</p>}
      {client.requiredEvidence.length > 0 && <p className="hint">Previsto neste local: {client.requiredEvidence.join(" + ")}</p>}

      {temChecklist ? (
        <>
          {/* O que: checklist dos vídeos obrigatórios em TODA passagem. Por quê: impossível registrar a chegada sem os 4 vídeos. */}
          <p className="hint">Marque cada vídeo depois de gravar e enviar no grupo do WhatsApp.</p>
          <div className="evidence-grid evidence-grid--column">
            {client.videos.map((label, index) => (
              <label key={label} className={`evidence-check ${videosFeitos.includes(label) ? "is-selected" : ""}`}>
                <input type="checkbox" checked={videosFeitos.includes(label)} onChange={() => toggleVideo(label)} />
                <span>
                  {label}
                  {index === 0 && <strong> — não pode faltar</strong>}
                </span>
              </label>
            ))}
          </div>
          <p className="muted">O app guarda só a confirmação; os arquivos de vídeo ficam no grupo do WhatsApp.</p>
        </>
      ) : (
        <>
          <div className="evidence-grid">
            {EVIDENCE_METHODS.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`evidence-choice ${method === item.name ? "is-selected" : ""}`}
                onClick={() => handleSelectMethod(item.name)}
              >
                <span className="evidence-choice__icon">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            ))}
          </div>

          {needsFile && (
            <div className="field">
              <span>Comprovante: {method}</span>
              <input key={method} type="file" accept={selected.accept} capture="environment" onChange={handleFileChange} />
            </div>
          )}
          {method === "Papel" && <p className="muted">Confirme que verificou o registro em papel no local.</p>}
        </>
      )}

      <div className="row">
        <button type="button" className="btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn btn--primary" onClick={handleConfirm} disabled={!canConfirm}>
          Confirmar chegada
        </button>
      </div>
      <p className="muted">Nesta versão, o arquivo selecionado não é enviado a nenhum servidor; só o nome fica salvo neste navegador.</p>
    </Modal>
  );
}