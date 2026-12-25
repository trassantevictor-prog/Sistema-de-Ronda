import { DESFAZER_MS } from "../constants";

// O que: faixa "Chegada registrada — Desfazer", que aparece por alguns segundos depois de um Cheguei.
// Conceito: componente de apresentação; o tempo restante é DERIVADO de "now" (a hora que o App já atualiza a cada segundo), sem timer próprio.
// Por quê: um Cheguei por engano contava como volta feita e não tinha como corrigir. Aqui o vigilante desfaz com um toque, antes de seguir viagem.
// Props: ultima = dados da última chegada (ou null); now = hora atual; onDesfazer = devolve o cliente ao estado de antes.
export default function DesfazerChegada({ ultima, now, onDesfazer }) {
  // O que: quanto tempo se passou desde a chegada. Por quê: passou o prazo, a faixa some sozinha (sem useEffect).
  // Math.max(0, ...): o "now" do App atualiza a cada segundo e pode estar um instante ATRÁS da chegada; sem isso a contagem começaria em 21s.
  const decorrido = ultima ? Math.max(0, now - ultima.at) : DESFAZER_MS;
  if (!ultima || decorrido >= DESFAZER_MS) return null;
  const segundos = Math.ceil((DESFAZER_MS - decorrido) / 1000);

  return (
    <div className="desfazer" role="status">
      <span>Chegada registrada em {ultima.nome}.</span>
      <button type="button" className="btn btn--small" onClick={onDesfazer}>
        ↶ Desfazer ({segundos}s)
      </button>
    </div>
  );
}
