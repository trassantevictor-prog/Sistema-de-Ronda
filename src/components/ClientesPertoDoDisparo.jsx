// O que: importa regras e formatação que já existem. Conceito: módulos ES.
import { DISPARO_MAX_PERTO, DISPARO_RAIO_METROS } from "../constants";
import { chaveDoEndereco } from "../utils/geocode";
import { formatKm } from "../utils/format";
import { toFullAddress } from "../utils/maps";
import { bairroDoCliente, clientesPerto, pontoDoEndereco } from "../utils/proximidade";

// O que: mostra, dentro do disparo, os clientes que AINDA PRECISAM de ronda e ficam perto do local do alarme.
// Conceito: componente de apresentação — recebe dados por props e só calcula valores derivados. Por quê: com o disparo no Centro e o vigilante em Navegantes,
// ele vê na hora se há cliente pendente no caminho e aproveita a ida para fazer a ronda lá.
// Props: clients = locais do plantão; coordenadas = { pontos, buscando, erro } do Hook useCoordenadas; variante = "painel" ou "alerta" (muda só o botão);
// onRotaPerto = função do App que abre o Google Maps passando pelos clientes e terminando no disparo.
export default function ClientesPertoDoDisparo({ disparo, clients, coordenadas, onNavigate, onRotaPerto, variante = "painel" }) {
  // O que: onde fica o disparo no mapa (ou null se ainda não se sabe). Conceito: valor derivado.
  const local = pontoDoEndereco(coordenadas.pontos, disparo.address);

  // O que: enquanto o disparo não tem ponto, explica o motivo (procurando, endereço não achado ou sem conexão). Conceito: early return. Por quê: nunca deixa o vigilante sem saber se "não tem ninguém perto" ou se "ainda não deu para saber".
  if (!local) {
    // O que: null no mapa de pontos = o mapa já foi consultado e não achou este endereço. Conceito: null (achei nada) é diferente de undefined (ainda não consultei).
    const naoAchou = coordenadas.pontos[chaveDoEndereco(toFullAddress(disparo.address))] === null;
    let texto = "Localizando o disparo no mapa para ver os clientes pendentes por perto…";
    if (naoAchou) texto = "Não achei este endereço no mapa; não dá para ver os clientes pendentes por perto.";
    else if (coordenadas.erro) texto = "Sem conexão com o serviço de mapa agora; não dá para ver os clientes pendentes por perto.";
    return (
      <p className="perto" role="status">
        {texto}
      </p>
    );
  }

  // O que: só os clientes que ainda faltam (pendentes) entram na conta; os já feitos ou em atendimento não precisam de ronda agora.
  const pendentes = clients.filter((client) => client.status === "pending");
  const perto = clientesPerto(local, pendentes, coordenadas.pontos);
  // O que: se ainda há endereços sendo localizados, a lista pode estar incompleta — avisa. Conceito: renderização condicional.
  const incompleto = coordenadas.buscando;

  return (
    <div className="perto">
      <strong>Clientes pendentes perto do disparo</strong>
      {perto.length === 0 ? (
        <p>
          Nenhum cliente pendente a menos de {formatKm(DISPARO_RAIO_METROS)} do disparo.
        </p>
      ) : (
        <ul className="perto__lista">
          {/* O que: um item por cliente, do mais perto ao mais longe do disparo. Conceito: lista com .map e key. */}
          {perto.map(({ client, distance }) => (
            <li key={client.id} className="perto__item">
              <span>
                {client.name} <span className="perto__dist">• {bairroDoCliente(client)} • {formatKm(distance)} do disparo</span>
              </span>
              {/* O que: abre o trajeto até o cliente. A função vem do App, que conhece a posição do GPS. */}
              <button type="button" className={`btn btn--small ${variante === "alerta" ? "btn--light" : ""}`} onClick={() => onNavigate(client)}>
                🧭 Trajeto
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* O que: abre UM trajeto no Google Maps: sai de onde você está, passa nos clientes pendentes perto e termina no disparo. Conceito: renderização condicional (só com cliente perto). */}
      {/* Por quê: o vigilante vai ao disparo e já aproveita o caminho para fazer a ronda de quem está por perto, sem montar a rota à mão. */}
      {perto.length > 0 && (
        <button type="button" className={`btn btn--small perto__rota ${variante === "alerta" ? "btn--light" : ""}`} onClick={() => onRotaPerto(disparo, perto.map(({ client }) => client))}>
          🧭 Rota passando pelos clientes perto
        </button>
      )}
      {perto.length === DISPARO_MAX_PERTO && <span className="perto__dist">Mostrando os {DISPARO_MAX_PERTO} mais perto.</span>}
      {incompleto && <span className="perto__dist">Ainda localizando outros endereços no mapa…</span>}
    </div>
  );
}
