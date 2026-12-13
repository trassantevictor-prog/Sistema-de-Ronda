// O que: importa o Hook de estado, dados fixos e funções da estratégia. Conceito: Hooks + módulos ES.
import { useState } from "react";
import { ESTRATEGIA_OPTIONS, ESTRATEGIA_VAZIA } from "../constants";
import { grupoDoCliente } from "../utils/clientRules";
import { labelDoGrupo, listarGrupos, usaSoEscolhidos } from "../utils/estrategia";
import Modal from "./Modal";

// O que: janela "Montar o plantão": escolhe os grupos, o modo de visitação e a ordem dos grupos.
// Conceito: formulário controlado com vários estados pequenos (lista de grupos, modo, opção do Google).
// Por quê: cada escolha tem o seu próprio estado; a tela sempre mostra exatamente o que está marcado.
// Props: mode = "start" (ao iniciar o plantão) ou "edit" (plantão já em andamento); estrategia = a última salva.
export default function EstrategiaModal({ mode, clients, estrategia, onConfirm, onClose }) {
  const isStart = mode === "start";

  // O que: grupos que existem nos clientes, com a contagem de locais. Conceito: valor derivado (calculado a cada render, sem useState).
  // Por quê: se um grupo novo aparecer no banco, ele entra na lista sozinho.
  const grupos = listarGrupos(clients);
  const existentes = grupos.map((grupo) => grupo.value);

  // O que: grupos marcados, NA ORDEM de visita. Conceito: useState com inicialização preguiçosa e array imutável.
  // Por quê: já abre com a última estratégia marcada (só os grupos que ainda existem); a ordem da lista É a ordem da ronda.
  const [selecionados, setSelecionados] = useState(() => estrategia.grupos.filter((grupo) => existentes.includes(grupo)));
  const [modo, setModo] = useState(estrategia.modo);
  // O que: se o Google pode escolher a melhor ordem DENTRO de cada grupo. Por quê: a ordem da planilha pode ser a que você quer seguir.
  const [otimizar, setOtimizar] = useState(estrategia.otimizar);

  // O que: "só os endereços que eu escolher" — liga/desliga a opção e guarda os ids escolhidos (quantos quiser, em cada grupo). Conceito: dois estados pequenos (boolean + array de ids).
  // Por quê: já abre com a última escolha salva, e quem não usa a opção continua com o plantão de sempre (todos os locais dos grupos marcados).
  const [soEscolhidos, setSoEscolhidos] = useState(() => usaSoEscolhidos(estrategia));
  const [escolhidos, setEscolhidos] = useState(() => estrategia.escolhidos ?? []);

  // O que: clientes de um grupo e, dentre eles, os escolhidos. Conceito: funções derivadas (filter), sem estado próprio.
  const clientesDoGrupo = (valor) => clients.filter((client) => grupoDoCliente(client) === valor);
  const escolhidosDoGrupo = (valor) => clientesDoGrupo(valor).filter((client) => escolhidos.includes(client.id));

  // O que: marca ou desmarca um endereço. Conceito: atualização funcional + array novo (imutabilidade).
  const toggleEscolhido = (client) =>
    setEscolhidos((atual) => (atual.includes(client.id) ? atual.filter((id) => id !== client.id) : [...atual, client.id]));

  // O que: marca todos os endereços de um grupo, ou limpa só aquele grupo. Por quê: atalho para grupos grandes (ex.: 24 endereços).
  const marcarGrupoInteiro = (valor) =>
    setEscolhidos((atual) => [...new Set([...atual, ...clientesDoGrupo(valor).map((client) => client.id)])]);
  const limparGrupo = (valor) => {
    const ids = clientesDoGrupo(valor).map((client) => client.id);
    setEscolhidos((atual) => atual.filter((id) => !ids.includes(id)));
  };

  // O que: marca ou desmarca um grupo. Marcar coloca no FIM da ordem. Conceito: atualização funcional + imutabilidade (cria um array novo).
  // Por quê: a ordem em que você toca nos grupos já vira a ordem de visita.
  const toggleGrupo = (valor) =>
    setSelecionados((atual) => (atual.includes(valor) ? atual.filter((grupo) => grupo !== valor) : [...atual, valor]));

  // O que: sobe (-1) ou desce (+1) um grupo na ordem de visita. Conceito: troca de posições numa CÓPIA do array.
  // Por quê: o React só percebe a mudança se o array for novo.
  const moverGrupo = (indice, passo) =>
    setSelecionados((atual) => {
      const destino = indice + passo;
      if (destino < 0 || destino >= atual.length) return atual;
      const copia = [...atual];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });

  // O que: total de locais dos grupos marcados. Conceito: estado derivado. Por quê: mostra o tamanho do plantão antes de começar.
  // Com "só os escolhidos" ligado, conta apenas os endereços marcados dos grupos que continuam marcados.
  const totalLocais = soEscolhidos
    ? selecionados.reduce((soma, valor) => soma + escolhidosDoGrupo(valor).length, 0)
    : grupos.filter((grupo) => selecionados.includes(grupo.value)).reduce((soma, grupo) => soma + grupo.total, 0);

  // O que: com a opção ligada, todo grupo marcado precisa ter pelo menos 1 endereço escolhido. Por quê: grupo sem escolha ficaria vazio na ronda.
  const faltaEscolher = soEscolhidos && selecionados.some((valor) => escolhidosDoGrupo(valor).length === 0);

  // O que: só deixa confirmar com pelo menos um grupo — ou se ainda não há nenhum grupo para escolher.
  // Por quê: o plantão nunca fica travado por falta de dados; sempre dá para iniciar.
  const canSubmit = (selecionados.length > 0 || grupos.length === 0) && !faltaEscolher;

  // O que: entrega a estratégia pronta ao App, que fecha a janela. Conceito: evento onSubmit + preventDefault.
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    // O que: só envia os escolhidos dos grupos que continuam marcados. Por quê: nenhuma escolha de um grupo desmarcado "vaza" para a ronda.
    const idsEscolhidos = selecionados.flatMap((valor) => escolhidosDoGrupo(valor).map((client) => client.id));
    onConfirm({ grupos: selecionados, modo, otimizar, soEscolhidos, escolhidos: soEscolhidos ? idsEscolhidos : [] });
  };

  return (
    <Modal title={isStart ? "Montar o plantão" : "Editar estratégia do plantão"} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        {/* O que: etapa 1 — escolher os grupos. <fieldset>/<legend> agrupam os campos para leitores de tela. */}
        <fieldset className="etapa">
          <legend>1. Quais grupos entram neste plantão?</legend>
          {grupos.length === 0 && <p className="muted">Nenhum cliente carregado ainda. Você pode iniciar sem estratégia.</p>}
          <div className="etapa__grupos">
            {/* O que: um checkbox por grupo. Conceito: lista com .map + key + input controlado (checked + onChange). */}
            {grupos.map((grupo) => (
              <label key={grupo.value} className="toggle">
                <input type="checkbox" checked={selecionados.includes(grupo.value)} onChange={() => toggleGrupo(grupo.value)} />
                <span>{grupo.label}</span>
                <span className="toggle__count">{grupo.total} {grupo.total === 1 ? "local" : "locais"}</span>
              </label>
            ))}
          </div>
          {grupos.length > 0 && (
            <div className="row">
              <button type="button" className="btn btn--small" onClick={() => setSelecionados(existentes)}>
                Marcar todos
              </button>
              <button type="button" className="btn btn--small" onClick={() => setSelecionados([])} disabled={selecionados.length === 0}>
                Limpar
              </button>
            </div>
          )}
        </fieldset>

        {/* O que: escolha opcional de QUAIS endereços de cada grupo entram na ronda (quantos quiser). Conceito: renderização condicional + checkboxes controlados.
            Por quê: o vigilante monta uma ronda sob medida, sem precisar visitar todos os locais dos grupos. */}
        {grupos.length > 0 && (
          <fieldset className="etapa">
            <legend>Escolher quais endereços de cada grupo (opcional)</legend>
            <label className="toggle">
              <input type="checkbox" checked={soEscolhidos} onChange={(event) => setSoEscolhidos(event.target.checked)} />
              <span>
                Fazer a ronda só com os endereços que eu escolher
                <span className="muted etapa__hint">Marque quantos quiser em cada grupo. Desmarcado, a ronda usa todos os locais dos grupos marcados.</span>
              </span>
            </label>
            {soEscolhidos && selecionados.length === 0 && <p className="muted">Marque os grupos acima para escolher os endereços.</p>}
            {soEscolhidos && selecionados.length > 0 && (
              <>
                <div className="row">
                  <button type="button" className="btn btn--small" onClick={() => setEscolhidos([])} disabled={escolhidos.length === 0}>
                    Limpar escolhas
                  </button>
                </div>
                {selecionados.map((valor) => {
                  const doGrupo = clientesDoGrupo(valor);
                  const marcados = escolhidosDoGrupo(valor).length;
                  return (
                    <div key={valor} className="escolha">
                      <div className="escolha__cabecalho">
                        <p className="escolha__titulo">
                          <strong>{labelDoGrupo(valor)}</strong> <span className="muted">{marcados} de {doGrupo.length} escolhidos</span>
                        </p>
                        <button type="button" className="btn btn--small" onClick={() => marcarGrupoInteiro(valor)} disabled={marcados === doGrupo.length}>
                          Marcar todos do grupo
                        </button>
                        <button type="button" className="btn btn--small" onClick={() => limparGrupo(valor)} disabled={marcados === 0}>
                          Limpar grupo
                        </button>
                      </div>
                      <div className="escolha__lista">
                        {doGrupo.map((client) => (
                          <label key={client.id} className="toggle">
                            <input type="checkbox" checked={escolhidos.includes(client.id)} onChange={() => toggleEscolhido(client)} />
                            <span>
                              {client.name}
                              <span className="muted etapa__hint">{client.address}{client.plano ? ` • ${client.plano}` : ""}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {faltaEscolher && <p className="hint">Escolha pelo menos 1 endereço em cada grupo marcado.</p>}
              </>
            )}
          </fieldset>
        )}

        {/* O que: etapa 2 — o modo de visitação. Conceito: input "radio" controlado (só uma opção por vez). */}
        <fieldset className="etapa">
          <legend>2. Estratégia de visitação</legend>
          {ESTRATEGIA_OPTIONS.map((item) => (
            <label key={item.value} className="toggle">
              <input type="radio" name="modo" value={item.value} checked={modo === item.value} onChange={() => setModo(item.value)} />
              <span>
                <strong>{item.label}</strong>
                <span className="muted etapa__hint">{item.description}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {/* O que: etapa 3 — ordem dos grupos. Só aparece no modo "grupo por grupo" e com 2 ou mais grupos marcados. Conceito: renderização condicional. */}
        {modo === "grupo" && selecionados.length > 1 && (
          <fieldset className="etapa">
            <legend>3. Ordem de visita dos grupos</legend>
            <ol className="ordem">
              {selecionados.map((valor, indice) => (
                <li key={valor} className="ordem__item">
                  <span className="ordem__pos">{indice + 1}º</span>
                  <span className="ordem__name">{labelDoGrupo(valor)}</span>
                  <button type="button" className="btn btn--small" onClick={() => moverGrupo(indice, -1)} disabled={indice === 0} aria-label={`Subir ${labelDoGrupo(valor)}`}>
                    ↑
                  </button>
                  <button type="button" className="btn btn--small" onClick={() => moverGrupo(indice, 1)} disabled={indice === selecionados.length - 1} aria-label={`Descer ${labelDoGrupo(valor)}`}>
                    ↓
                  </button>
                </li>
              ))}
            </ol>
          </fieldset>
        )}

        {/* O que: opção da rota dentro do grupo. Só faz sentido no modo "grupo por grupo". */}
        {modo === "grupo" && (
          <label className="toggle">
            <input type="checkbox" checked={otimizar} onChange={(event) => setOtimizar(event.target.checked)} />
            <span>
              Deixar o Google escolher a melhor ordem dentro de cada grupo
              <span className="muted etapa__hint">Desmarcado, a rota segue a ordem do roteiro.</span>
            </span>
          </label>
        )}

        {/* O que: resumo do que foi escolhido. Conceito: renderização condicional + estado derivado. */}
        {selecionados.length > 0 && (
          <p className="hint">
            {selecionados.length} {selecionados.length === 1 ? "grupo" : "grupos"} • {totalLocais} {totalLocais === 1 ? "local" : "locais"} neste plantão
          </p>
        )}

        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--success" disabled={!canSubmit}>
            {isStart ? "▶ Iniciar plantão" : "Salvar estratégia"}
          </button>
        </div>
        {/* O que: saída de emergência: inicia com todos os locais, sem estratégia. Por quê: nada pode impedir o vigilante de começar a ronda. */}
        {isStart && (
          <button type="button" className="link-button" onClick={() => onConfirm({ ...ESTRATEGIA_VAZIA })}>
            Iniciar sem estratégia (mostrar todos os locais)
          </button>
        )}
      </form>
    </Modal>
  );
}
