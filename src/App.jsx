// O que: importa useState. Conceito: Hook de estado. Por quê: o App guarda o que é compartilhado entre vários componentes (busca, filtro, janelas abertas).
import { useState } from "react";

// O que: importa os componentes da tela. Conceito: componentização (cada pedaço da interface é uma função). Por quê: telas grandes ficam fáceis de ler e de mudar.
import ArrivalModal from "./components/ArrivalModal";
import ClientCard from "./components/ClientCard";
import ClientFilters from "./components/ClientFilters";
import ClientFormModal from "./components/ClientFormModal";
import DisparoAlert from "./components/DisparoAlert";
import DisparoFormModal from "./components/DisparoFormModal";
import DesfazerChegada from "./components/DesfazerChegada";
import DisparosPanel from "./components/DisparosPanel";
import EstrategiaModal from "./components/EstrategiaModal";
import EstrategiaPanel from "./components/EstrategiaPanel";
import HistoryPanel from "./components/HistoryPanel";
import SettingsPanel from "./components/SettingsPanel";
import ShiftPanel from "./components/ShiftPanel";
import StatsCards from "./components/StatsCards";
import VisitasSemanais from "./components/VisitasSemanais";
import Toasts from "./components/Toasts";

// O que: importa configurações, Hooks próprios e funções puras. Por quê: o App só junta as peças; as regras vivem nesses arquivos.
import AuthScreen from "./components/AuthScreen";
import { DEFAULT_SETTINGS, DISPARO_ABRE_MAPA, GRUPO_OPTIONS } from "./constants";
import { useAlerts } from "./hooks/useAlerts";
import { useAuth } from "./hooks/useAuth";
import { useAvisoDisparoPerto } from "./hooks/useAvisoDisparoPerto";
import { useCoordenadas } from "./hooks/useCoordenadas";
import { useDisparos } from "./hooks/useDisparos";
import { useEstrategia } from "./hooks/useEstrategia";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useNow } from "./hooks/useNow";
import { useRonda } from "./hooks/useRonda";
import { useShift } from "./hooks/useShift";
import { concluidoHoje, faltaTexto, matchesFilter, matchesGrupo, matchesSearch, precisaVisitaHoje, resumoSemanal, voltasQueFaltam } from "./utils/clientRules";
import { aplicarEstrategia, nomeDaEstrategia, resumoDaEstrategia } from "./utils/estrategia";
import { prioridadeDe } from "./data/prioridades";
import { openDirections, toFullAddress, toOrigin } from "./utils/maps";
// O que: fundo de radar (versão calma) e escudo da marca, os mesmos da tela de login. Conceito: componentes de apresentação reaproveitados.
import FundoRadar from "./components/FundoRadar";
import EscudoRadar from "./components/EscudoRadar";

// O que: componente raiz — monta o painel inteiro.
// Conceito: componente de função que devolve JSX; ele "compõe" os Hooks e os filhos. Por quê: é o único lugar que conhece todas as peças do sistema.
export default function App() {
  // O que: hora atual, atualizada a cada segundo. Conceito: Custom Hook. Por quê: faz os cronômetros andarem sozinhos.
  const now = useNow();
  // O que: preferências de aviso salvas no navegador. Conceito: estado persistente.
  const [settings, setSettings] = useLocalStorage("ronda_settings", DEFAULT_SETTINGS);
  // O que: sistema de avisos (lista na tela + função notify). Por quê: qualquer ação do app avisa com uma linha.
  const { toasts, notify } = useAlerts(settings);

  // O que: sessão do usuário (Supabase Auth). Por quê: o useRonda precisa saber QUEM está logado para carregar os dados dele.
  const auth = useAuth();
  // O que: a tela de entrada da demonstração tem dois modos (entrar e criar conta). Por quê: cada visitante cria a própria conta e usa a própria lista.
  const handleAuth = (mode, email, password, fullName) =>
    mode === "signin"
      ? auth.signIn(email, password)
      : auth.signUp(email, password, fullName);

  // O que: clientes, histórico e ações do roteiro (chegar, concluir, abater...). Por quê: agora os dados vêm do Supabase, filtrados por usuário.
  const ronda = useRonda(now, notify, auth.user);

  // O que: plantão e GPS (início, distância, posição).
  const shift = useShift(ronda.addHistory, notify);

  // O que: disparos de alarme (registrar, ordenar por urgência, verificar).
  // Por quê: o painel e o alerta de tela cheia leem a mesma lista, então os dois ficam sempre iguais.
  const disparos = useDisparos(notify, ronda.addHistory);

  // O que: estratégia do plantão (grupos escolhidos, ordem e modo de visitação), salva no aparelho.
  // Por quê: ao iniciar o plantão o vigilante escolhe quantos grupos precisar; lista, estatísticas e rotas passam a mostrar só eles.
  const { estrategia, saveEstrategia, verTodos, setVerTodos } = useEstrategia();

  // O que: texto da busca e filtro escolhido. Conceito: useState — "estado levantado": moram no App porque a lista filtrada é desenhada aqui.
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [grupo, setGrupo] = useState("all");
  // O que: último comando geral da sanfona ("recolher todos" ou "expandir todos"). "n" sobe a cada clique, para o card perceber que é um comando novo.
  // Conceito: estado levantado + "sinal" para os filhos. Por quê: cada card continua dono do seu aberto/fechado; o App só manda a ordem geral. n = 0 significa que ninguém clicou ainda.
  const [comandoSanfona, setComandoSanfona] = useState({ aberto: true, n: 0 });
  // O que: controla a janela de cadastro (aberta/fechada). Conceito: estado booleano.
  const [isFormOpen, setIsFormOpen] = useState(false);
  // O que: cliente que está sendo editado (null = nenhum). Conceito: estado que guarda "qual item" — o modal de edição abre quando há um cliente aqui.
  const [clienteEmEdicao, setClienteEmEdicao] = useState(null);
  // O que: cliente que está registrando chegada (null = janela fechada). Conceito: estado que guarda "qual item está selecionado".
  const [arrivalClient, setArrivalClient] = useState(null);
  // O que: controla a janela de registro de disparo (aberta/fechada). Conceito: estado booleano.
  const [isDisparoFormOpen, setIsDisparoFormOpen] = useState(false);
  // O que: janela da estratégia: null = fechada, "start" = ao iniciar o plantão, "edit" = com o plantão em andamento. Conceito: estado que guarda "qual modo está aberto".
  const [estrategiaModal, setEstrategiaModal] = useState(null);

  // O que: a estratégia só vale com o plantão em andamento e com ao menos um grupo escolhido. Conceito: estado derivado.
  // Por quê: fora do plantão (ou sem estratégia) o painel mostra todos os locais, como sempre foi.
  const estrategiaAtiva = shift.startedAt > 0 && estrategia.grupos.length > 0;
  // O que: locais que fazem parte do plantão, já na ordem da estratégia. Por quê: lista, estatísticas, status por voz e rotas leem este MESMO resultado.
  const clientesDoPlantao = estrategiaAtiva ? aplicarEstrategia(ronda.clients, estrategia) : ronda.clients;
  // O que: durante o plantão com estratégia, a Estratégia é a tela única (paradas, voltas, cronômetros e Cheguei); os cards completos só aparecem em "Ver todos os locais".
  // Por quê: o vigilante em cima da moto não precisa de dois menus; a lista completa serve para buscar, filtrar, abrir "Nova contagem" e excluir cliente.
  const mostrandoEstrategia = estrategiaAtiva && !verTodos;

  // O que: lista que aparece na tela = clientes que passam na busca E no filtro.
  // Conceito: estado derivado (calculado a cada render, não guardado). Por quê: nunca fica desatualizada em relação aos dados.
  // O que: parte de "clientesDoPlantao" (e não de ronda.clients). Por quê: "Ver todos os locais" mostra só os locais DA ESTRATÉGIA do plantão; sem estratégia, clientesDoPlantao já é a lista inteira.
  const visibleClients = clientesDoPlantao.filter((client) => matchesSearch(client, search) && matchesFilter(client, filter, now, ronda.visitCountFor(client), ronda.visitCountFor(client, "ronda")) && matchesGrupo(client, grupo));

  // O que: coordenadas dos endereços, descobertas em segundo plano enquanto há plantão ou disparo em aberto. Conceito: Hook que devolve { pontos, buscando, erro }.
  // Por quê: "mais perto por bairro" e "clientes perto do disparo" precisam de coordenadas; descobrindo antes, a resposta aparece na hora. Os disparos vão PRIMEIRO na fila (são urgentes).
  const precisaDoMapa = shift.startedAt > 0 || disparos.abertos.length > 0;
  const enderecosParaLocalizar = precisaDoMapa
    ? [...disparos.abertos, ...clientesDoPlantao].filter((item) => item.address).map((item) => toFullAddress(item.address))
    : [];
  const coordenadas = useCoordenadas(enderecosParaLocalizar);
  // O que: voz e aviso "N clientes pendentes perto do disparo", uma vez por disparo novo. Por quê: o vigilante fica sabendo sem olhar o celular.
  useAvisoDisparoPerto({ disparos: disparos.abertos, clients: clientesDoPlantao, coordenadas, notify, marcarAvisado: disparos.marcarPertoAvisado });

  // O que: liga/desliga uma preferência de aviso. Conceito: atualização funcional + chave computada [key]. Por quê: uma função serve para as três opções.
  const toggleSetting = (key) => setSettings((current) => ({ ...current, [key]: !current[key] }));

  // O que: fala (e mostra) o resumo da ronda. Por quê: o vigilante ouve o andamento sem olhar o celular.
  const speakStatus = () => {
    // O que: "pendentes" = quem ainda precisa de visita nesta ronda (inclui o plano semanal que ainda deve visita) e "concluídos" = quem terminou TODAS as passagens e não precisa mais de visita hoje; as voltas que faltam entram na fala.
    // Por quê: o vigilante ouve se ainda precisa retornar, com os mesmos números do painel.
    const pendentes = clientesDoPlantao.filter((client) => precisaVisitaHoje(client, ronda.visitCountFor(client), ronda.visitCountFor(client, "ronda"))).length;
    const concluidos = clientesDoPlantao.filter((client) => concluidoHoje(client, ronda.visitCountFor(client), ronda.visitCountFor(client, "ronda"))).length;
    const voltas = clientesDoPlantao.reduce((total, client) => total + voltasQueFaltam(client, ronda.visitCountFor(client)), 0);
    // O que: visitas dos planos semanais que ainda faltam nesta semana. Por quê: o vigilante ouve se alguma visita semanal ainda é cobrada.
    const semana = resumoSemanal(clientesDoPlantao, ronda.visitCountFor, now);
    const falaSemana = semana.total > 0 ? ` Visitas da semana: ${faltaTexto(semana.total, "visita").toLowerCase()}. A semana termina ${semana.prazo.restante}, segunda-feira ao meio-dia.` : "";
    notify(`Status da ronda: ${pendentes} pendentes e ${concluidos} concluídos. ${voltas > 0 ? `${faltaTexto(voltas, "volta")}.` : "Nenhuma volta faltando."}${falaSemana}`);
  };

  // O que: avisa, na tela e por voz, as visitas dos planos semanais (MASTER, PLUS...) que ainda faltam nesta semana. Conceito: função que lê o resumo e dispara notify.
  // Por quê: ao iniciar o plantão o vigilante já sabe que esta semana ainda tem visita semanal a fazer — e até quando. Nas últimas 48 h o aviso é "alert" (toca o alarme).
  // A voz é enfileirada ({ enfileirar: true }) para não cortar o "Plantão iniciado".
  const avisarSemanais = (lista) => {
    const { devendo, total, prazo } = resumoSemanal(lista, ronda.visitCountFor, now);
    if (total === 0) return;
    const locais = `${devendo.length} ${devendo.length === 1 ? "local" : "locais"}`;
    const nomes = devendo.slice(0, 5).map((item) => `${item.client.name}, ${item.faltam === 1 ? "uma visita" : `${item.faltam} visitas`}`);
    const resto = devendo.length > 5 ? ` E mais ${devendo.length - 5}.` : "";
    notify(
      `Atenção: esta semana ${faltaTexto(total, "visita semanal", "visitas semanais").toLowerCase()} em ${locais}. ${prazo.texto}.`,
      prazo.urgente ? "alert" : "info",
      `Atenção. Esta semana ${faltaTexto(total, "visita semanal", "visitas semanais").toLowerCase()} em ${locais}. ${nomes.join(". ")}.${resto} A semana termina ${prazo.restante}, segunda-feira ao meio-dia.`,
      { enfileirar: true }
    );
  };

  // O que: abre o Google Maps até um local (cliente ou disparo), saindo da posição do GPS (se houver plantão ativo).
  // Conceito: função reaproveitada por componentes diferentes. Por quê: qualquer objeto com "address" serve, então o trajeto não é escrito duas vezes.
  const navigateTo = (place) =>
    openDirections({ origin: toOrigin(shift.position), destination: toFullAddress(place.address) });

  // O que: abre o Google Maps saindo do GPS, passando pelos clientes pendentes perto do disparo e TERMINANDO no endereço do disparo.
  // Conceito: mesma função openDirections, agora com paradas intermediárias (waypoints). Por quê: o vigilante vai ao disparo e faz a ronda de quem está no caminho.
  // A lista "clientes" vem do mais perto ao mais longe do disparo; o .reverse() inverte a ordem para o trajeto chegar ao disparo pelos que estão mais longe primeiro.
  // O .filter (que já devolve uma lista nova, então o .reverse() não mexe na original) tira o cliente que fica NO endereço do disparo: ele já é o destino, não precisa virar parada também.
  const navigateViaClientes = (disparo, clientes) =>
    openDirections({
      origin: toOrigin(shift.position),
      destination: toFullAddress(disparo.address),
      waypoints: clientes
        .filter((client) => client.address !== disparo.address)
        .reverse()
        .map((client) => toFullAddress(client.address)),
    });

  // O que: registra o disparo e, se ele manda parar a ronda (gravíssima), já abre o Google Maps até o local.
  // Conceito: função que chama outra e depois um efeito do navegador. Por quê: a abertura precisa acontecer DENTRO do toque em "Registrar disparo" — o celular bloqueia janelas abertas depois, sem toque.
  const registrarDisparo = (dados) => {
    disparos.addDisparo(dados);
    if (DISPARO_ABRE_MAPA && prioridadeDe(dados.priority).stopsRonda) navigateTo(dados);
  };

  // O que: confirma antes de dar o disparo como verificado. Por quê: um toque sem querer não pode liberar a ronda no meio de uma ocorrência.
  const verifyDisparo = (disparo) => {
    if (window.confirm(`Confirma que o disparo em ${disparo.local} foi verificado?`)) disparos.verifyDisparo(disparo);
  };

  // O que: confirma antes de descartar. Por quê: descartar vale só para disparo registrado por engano.
  const discardDisparo = (disparo) => {
    if (window.confirm("Descartar este disparo? Use só se ele foi registrado por engano.")) disparos.discardDisparo(disparo);
  };

  // O que: recebe a estratégia montada na janela, guarda e, se for o início do plantão, inicia o plantão com ela.
  // Conceito: um handler que une dois Hooks (useEstrategia e useShift). Por quê: o plantão já começa com a lista filtrada, sem passo extra.
  const confirmEstrategia = (nova) => {
    saveEstrategia(nova);
    if (estrategiaModal === "start") {
      shift.startShift(resumoDaEstrategia(nova));
      // O que: depois de iniciar, avisa as visitas semanais pendentes dos grupos escolhidos (a estratégia nova ainda não está em "clientesDoPlantao").
      avisarSemanais(aplicarEstrategia(ronda.clients, nova));
    } else {
      ronda.addHistory(`Estratégia do plantão atualizada. ${resumoDaEstrategia(nova)}`);
      notify("Estratégia do plantão atualizada.", "success");
    }
    setEstrategiaModal(null);
  };

  // O que: pergunta o nome do colega e, se informado, abate o cliente por ele. Conceito: função do App passada por props. Por quê: o card e a parada da Estratégia usam o MESMO pedido de nome.
  const abaterPorColega = (client) => {
    const colega = window.prompt("Qual colega realizou o atendimento?");
    if (colega?.trim()) ronda.finishByColleague(client, colega.trim());
  };

  // O que: encerra a sessão no Supabase depois de confirmar. O useAuth percebe a saída e o App volta sozinho para a tela de login.
  // Conceito: função assíncrona que chama uma ação do Hook (auth.signOut). Por quê: antes não existia botão para sair, então não dava para trocar de conta.
  const handleSignOut = async () => {
    if (!window.confirm("Deseja sair da conta?")) return;
    const { error } = await auth.signOut();
    if (error) notify("Não foi possível sair. Tente novamente.", "alert");
  };

  // O que: enquanto o Supabase verifica a sessão salva, mostra um aviso simples. Por quê: evita piscar a tela de login para quem já estava logado.
  if (auth.loading) return <p className="muted">Carregando...</p>;
  // O que: sem usuário logado, mostra a tela de entrada em vez do painel. Por quê: as políticas do banco exigem usuário autenticado.
  if (!auth.user) return <AuthScreen onAuth={handleAuth} />;

  return (
    // O que: <></> é um Fragmento — agrupa elementos sem criar uma <div> extra. Conceito: JSX precisa de um único elemento raiz.
    <>
      {/* O que: fundo parado atrás do painel (calmo = sem varredura animada). Por quê: dá identidade visual sem distrair nem gastar bateria. */}
      <FundoRadar calmo />
      <header className="topbar">
        <div className="container topbar__content">
          <span className="topbar__icon">
            <EscudoRadar />
          </span>
          <div>
            <h1>SISTEMA DE RONDA</h1>
            <p className="muted">Painel operacional</p>
          </div>
          {/* O que: botão "Sair" no topo, alinhado à direita. Conceito: evento onClick chamando uma função do componente. Por quê: é o caminho para sair da conta e voltar ao login. */}
          <button type="button" className="btn btn--small topbar__logout" onClick={handleSignOut}>
            Sair
          </button>
        </div>
      </header>

      <main className="container">
        <section className="panel-head">
          <div>
            <p className="eyebrow">Central de acompanhamento</p>
            <h2>Painel da ronda</h2>
            <p className="muted">Acompanhe clientes, registros de chegada e tempo de atendimento.</p>
          </div>
          <div className="row">
            {/* O que: abre a janela de registro do disparo. Por quê: o aviso chega no grupo do WhatsApp; o vigilante registra aqui em poucos toques. */}
            <button type="button" className="btn btn--alarm" onClick={() => setIsDisparoFormOpen(true)}>
              🚨 Disparo de alarme
            </button>
            <button type="button" className="btn" onClick={speakStatus}>
              🎧 Ouvir status
            </button>
            {/* O que: abre a janela de cadastro mudando o estado para true. Conceito: evento onClick + setState + renderização condicional (&&). */}
            <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
              ＋ Novo cliente
            </button>
          </div>
        </section>

        {/* O que: cada componente recebe só o que precisa. Conceito: props (dados descem; eventos sobem por funções). */}
        <DisparosPanel disparos={disparos.abertos} clients={clientesDoPlantao} coordenadas={coordenadas} now={now} onNavigate={navigateTo} onRotaPerto={navigateViaClientes} onVerify={verifyDisparo} onDiscard={discardDisparo} />
        {/* O que: aviso das visitas semanais (MASTER, PLUS...) que ainda faltam nesta semana, com o prazo. Conceito: componente que só aparece se houver plano semanal. */}
        <VisitasSemanais clients={clientesDoPlantao} now={now} visitCountFor={ronda.visitCountFor} position={shift.position} onNavigate={navigateTo} onArrive={setArrivalClient} />
        <StatsCards clients={clientesDoPlantao} now={now} visitCountFor={ronda.visitCountFor} />
        <SettingsPanel settings={settings} onToggle={toggleSetting} />
        <ShiftPanel
          startedAt={shift.startedAt}
          now={now}
          distanceMeters={shift.distanceMeters}
          gpsStatus={shift.gpsStatus}
          onStart={() => setEstrategiaModal("start")}
          onEnd={shift.endShift}
        />
        {/* O que: painel da estratégia só aparece com o plantão em andamento. Conceito: renderização condicional. */}
        {shift.startedAt > 0 && (
          <EstrategiaPanel
            estrategia={estrategia}
            clients={clientesDoPlantao}
            now={now}
            position={shift.position}
            coordenadas={coordenadas}
            visitCountFor={ronda.visitCountFor}
            onNavigate={navigateTo}
            onArrive={setArrivalClient}
            onColleague={abaterPorColega}
            onEdit={() => setEstrategiaModal("edit")}
          />
        )}

        {/* O que: aviso do que a tela está mostrando + botão para alternar entre a Estratégia e a lista completa. Conceito: renderização condicional + estado booleano alternado. */}
        {estrategiaAtiva && (
          <p className="banner">
            {verTodos
              ? `Mostrando os cards dos ${clientesDoPlantao.length} locais do plantão.`
              : `Plantão: ${nomeDaEstrategia(estrategia)} (${clientesDoPlantao.length} locais). Os cards dos clientes ficam em "Ver todos os locais".`}{" "}
            <button type="button" className="link-button" onClick={() => setVerTodos(!verTodos)}>
              {verTodos ? "Voltar ao plantão" : "Ver todos os locais"}
            </button>
          </p>
        )}

        {/* O que: a lista completa de clientes só existe fora do plantão (ou em "Ver todos os locais"). Conceito: renderização condicional. */}
        {!mostrandoEstrategia && (
          <section>
            <div className="list-head">
              <div>
                <h3>Clientes do roteiro</h3>
                <p className="muted">{clientesDoPlantao.length} locais • sincronizados com a sua conta.</p>
              </div>
              <ClientFilters search={search} onSearchChange={setSearch} filter={filter} onFilterChange={setFilter} grupo={grupo} onGrupoChange={setGrupo} grupoOptions={GRUPO_OPTIONS} />
            </div>

            {/* O que: botões que fecham ou abrem TODOS os cards de uma vez. Conceito: setState com função (usa o valor anterior). Por quê: com 90 clientes a lista fica longa; recolher deixa só os nomes à vista. */}
            {visibleClients.length > 0 && (
              <div className="list-actions">
                <button type="button" className="btn btn--small" onClick={() => setComandoSanfona((atual) => ({ aberto: false, n: atual.n + 1 }))}>
                  ▲ Recolher todos
                </button>
                <button type="button" className="btn btn--small" onClick={() => setComandoSanfona((atual) => ({ aberto: true, n: atual.n + 1 }))}>
                  ▼ Expandir todos
                </button>
              </div>
            )}

            <div className="client-grid">
              {/* O que: um ClientCard por cliente visível. Conceito: lista com .map e key={client.id}. Por quê: o React sabe exatamente qual card mudou e atualiza só ele. */}
              {visibleClients.map((client) => (
                <ClientCard
                  key={client.id}
                  client={client}
                  now={now}
                  visitCountFor={ronda.visitCountFor}
                  comandoSanfona={comandoSanfona}
                  onArrive={setArrivalClient}
                  onReopen={ronda.reopenClient}
                  onColleague={abaterPorColega}
                  onNavigate={navigateTo}
                  onEdit={setClienteEmEdicao}
                  onDelete={ronda.deleteClient}
                />
              ))}
            </div>
            {/* O que: roteiro vazio (conta nova): oferece os clientes de exemplo. Conceito: renderização condicional com &&. */}
            {!ronda.loading && ronda.clients.length === 0 && (
              <div className="card">
                <h4>Seu roteiro está vazio</h4>
                <p className="muted">Carregue clientes fictícios para conhecer o painel, ou cadastre o seu primeiro cliente em “Novo cliente”.</p>
                <div className="row">
                  <button type="button" className="btn btn--primary" onClick={ronda.addExampleClients}>
                    📥 Carregar clientes de exemplo
                  </button>
                </div>
              </div>
            )}
            {/* O que: mensagem de "nada encontrado" só quando EXISTEM clientes mas o filtro escondeu todos. Por quê: com o roteiro vazio, o cartão acima já orienta. */}
            {!ronda.loading && ronda.clients.length > 0 && visibleClients.length === 0 && <p className="empty">Nenhum cliente encontrado. Altere o filtro ou cadastre um novo cliente.</p>}
          </section>
        )}

        <HistoryPanel history={ronda.history} onClear={ronda.clearHistory} />

        <footer className="footer">Os dados ficam salvos na sua conta e acompanham qualquer dispositivo.</footer>
      </main>

      {/* O que: as janelas só existem enquanto estiverem abertas. Conceito: renderização condicional (monta/desmonta o componente). Por quê: ao fechar, o estado interno do formulário é descartado e a próxima abertura começa limpa. */}
      {isFormOpen && <ClientFormModal onSave={ronda.addClient} onClose={() => setIsFormOpen(false)} />}
      {/* O que: o MESMO formulário, agora com o cliente escolhido (modo edição). Por quê: um formulário só para cadastrar e editar. */}
      {clienteEmEdicao && <ClientFormModal client={clienteEmEdicao} onSave={(campos) => ronda.editClient(clienteEmEdicao.id, campos)} onClose={() => setClienteEmEdicao(null)} />}
      {arrivalClient && <ArrivalModal client={arrivalClient} onConfirm={ronda.registerArrival} onClose={() => setArrivalClient(null)} />}
      {estrategiaModal && <EstrategiaModal mode={estrategiaModal} clients={ronda.clients} estrategia={estrategia} onConfirm={confirmEstrategia} onClose={() => setEstrategiaModal(null)} />}
      {isDisparoFormOpen && <DisparoFormModal clients={ronda.clients} onSave={registrarDisparo} onClose={() => setIsDisparoFormOpen(false)} />}

      {/* O que: alerta de tela cheia enquanto houver disparo gravíssimo em aberto. Conceito: renderização condicional. Por quê: "parar a ronda" não pode ser fácil de ignorar. */}
      {disparos.disparoGravissimo && (
        <DisparoAlert disparo={disparos.disparoGravissimo} clients={clientesDoPlantao} coordenadas={coordenadas} settings={settings} onNavigate={navigateTo} onRotaPerto={navigateViaClientes} onVerify={verifyDisparo} onDiscard={discardDisparo} />
      )}

      {/* O que: faixa "Desfazer" por alguns segundos depois de cada Cheguei. Conceito: componente que some sozinho (o tempo vem de "now"). Por quê: corrige um toque errado sem deixar a visita contando. */}
      <DesfazerChegada ultima={ronda.ultimaChegada} now={now} onDesfazer={ronda.desfazerChegada} />

      <Toasts toasts={toasts} />
    </>
  );
}