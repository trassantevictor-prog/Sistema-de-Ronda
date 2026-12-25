// Legenda dos comentários (vale para todos os arquivos do projeto):
//   O que    → o que a linha faz
//   Conceito → conceito do React envolvido ("JS puro" quando não é React)
//   Por quê  → como isso resolve o problema do Sistema de Ronda

// O que: tempo do cronômetro entre uma passagem e a PRÓXIMA (1h30 em milissegundos). Ele começa na CHEGADA: o botão Cheguei já encerra a passagem.
// Conceito: JS puro (constante nomeada). Por quê: evita "número mágico" espalhado; para mudar o prazo, edita-se só aqui.
export const TIMER_DURATION_MS = 90 * 60 * 1000;

// O que: por quanto tempo (20 s) o botão "Desfazer" fica na tela depois de um Cheguei.
// Conceito: JS puro (constante nomeada). Por quê: dá tempo de corrigir um toque errado sem deixar a opção aberta para sempre.
export const DESFAZER_MS = 20 * 1000;

// O que: quando faltarem menos de 15 minutos, o cronômetro muda de cor.
// Conceito: JS puro. Por quê: o vigilante percebe que o prazo está acabando antes de estourar.
export const WARNING_MS = 15 * 60 * 1000;

// O que: quantos eventos o histórico guarda no navegador.
// Conceito: JS puro. Por quê: impede que o armazenamento local cresça sem limite.
export const HISTORY_LIMIT = 30;

// O que: quantos eventos aparecem na tela do histórico.
// Conceito: JS puro. Por quê: mantém o painel curto; o resto fica guardado.
export const HISTORY_VISIBLE = 10;

// O que: quanto tempo (ms) cada aviso flutuante fica na tela.
// Conceito: JS puro. Por quê: o aviso some sozinho e não precisa ser fechado no meio da ronda.
export const TOAST_DURATION_MS = 5500;

// O que: complemento colocado no fim de cada endereço antes de abrir o mapa.
// Conceito: JS puro. Por quê: o roteiro só tem "Rua, número"; o Google Maps precisa saber a cidade.
export const CITY_SUFFIX = ", Porto Alegre, RS, Brasil";

// O que: configurações iniciais de avisos (tudo ligado).
// Conceito: objeto usado como valor inicial de um estado. Por quê: o app já nasce avisando por voz, tela e som.
export const DEFAULT_SETTINGS = { voice: true, screenAlerts: true, sound: true };

// O que: lista das opções de aviso que viram checkboxes.
// Conceito: renderização de listas (dados viram JSX com .map). Por quê: adicionar um aviso novo é só incluir uma linha aqui.
export const SETTING_OPTIONS = [
  { key: "voice", label: "Voz" },
  { key: "screenAlerts", label: "Alertas na tela" },
  { key: "sound", label: "Som de alarme" },
];

// O que: opções do filtro da lista de clientes.
// Conceito: renderização de listas. Por quê: o <select> é montado a partir destes dados, sem repetir <option> na mão.
export const FILTER_OPTIONS = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "done", label: "Concluídos" },
  { value: "volta", label: "Faltam voltas" },
  { value: "alert", label: "Com alerta" },
];

// O que: grupos do roteiro: Região Norte (N1–N4), Região Central (C1–C3) e Região Sul (S3). Conceito: dados separados da interface.
// Por quê: o filtro, o cadastro, a ordem da lista e a estratégia do plantão leem esta lista; incluir um grupo novo (ex.: S1, S2, C4) é uma linha nova aqui.
export const GRUPO_OPTIONS = [
  { value: "all", label: "Todos os grupos" },
  { value: "N1", label: "Grupo N1" },
  { value: "N2", label: "Grupo N2" },
  { value: "N3", label: "Grupo N3" },
  { value: "N4", label: "Grupo N4" },
  { value: "C1", label: "Grupo C1" },
  { value: "C2", label: "Grupo C2" },
  { value: "C3", label: "Grupo C3" },
  { value: "S3", label: "Grupo S3" },
];

// O que: nome de cada situação do cliente, em português.
// Conceito: JS puro (objeto como dicionário). Por quê: o código usa "pending"/"done"; a tela mostra o texto amigável.
export const STATUS_LABELS = { pending: "Pendente", done: "Concluído" };

// O que: formas de comprovar a chegada. "accept" diz que tipo de arquivo o campo aceita (null = nenhum arquivo).
// Conceito: renderização de listas. Por quê: Foto e Vídeo exigem arquivo; Papel é só confirmação.
export const EVIDENCE_METHODS = [
  { name: "Foto", icon: "📷", accept: "image/*" },
  { name: "Papel", icon: "📄", accept: null },
  { name: "Vídeo", icon: "🎥", accept: "video/*" },
];

// O que: só os grupos (N1..N4, C1..C3, S3), sem a opção "Todos os grupos". Conceito: valor derivado de outro dado (.filter + .map).
// Por quê: o formulário de cadastro precisa dos grupos reais; o filtro continua usando GRUPO_OPTIONS (que tem o "Todos").
export const GRUPOS = GRUPO_OPTIONS.filter((option) => option.value !== "all").map((option) => option.value);

// O que: regra de cada plano = quantas visitas o cliente exige e em qual período elas se contam.
//   periodo "ronda"  → o número vale por ronda (VIP 1 = 1x, VIP 2 = 2x ...).
//   periodo "semana" → o número vale por semana (MASTER = 2x por semana).
// Conceito: objeto usado como dicionário. Por quê: a regra mora num lugar só; mudar o MASTER para 3x é editar uma linha.
export const PLANOS = {
  "VIP 1": { visitas: 1, periodo: "ronda" },
  "VIP 2": { visitas: 2, periodo: "ronda" },
  "VIP 3": { visitas: 3, periodo: "ronda" },
  "VIP 4": { visitas: 4, periodo: "ronda" },
  "VIP 5": { visitas: 5, periodo: "ronda" },
  MASTER: { visitas: 2, periodo: "semana" },
  PLUS: { visitas: 1, periodo: "semana" },
};

// O que: nomes dos planos, na ordem acima (opções do formulário de cadastro). Conceito: Object.keys.
export const PLANO_OPTIONS = Object.keys(PLANOS);

// O que: a ronda é noturna e passa da meia-noite; por isso o "dia da ronda" vai do meio-dia ao meio-dia seguinte.
// Conceito: JS puro (constante nomeada). Por quê: sem isso, a visita das 23h e a das 02h cairiam em "dias" diferentes e o contador zeraria no meio da ronda.
export const RONDA_VIRADA_MS = 12 * 60 * 60 * 1000;

// ---------- Estratégia do plantão (grupos + ordem + modo de visitação) ----------
// Obs.: "plano" já é o plano contratado do cliente (VIP, MASTER, PLUS); por isso o que o vigilante monta ao iniciar o plantão se chama "estratégia".

// O que: código do "grupo" dos clientes que não têm grupo. Conceito: JS puro (constante nomeada).
// Por quê: quem estiver sem grupo também pode entrar no plantão; sem isso ele sumiria da lista.
export const SEM_GRUPO = "sem";

// O que: os modos de visitação que o vigilante escolhe ao montar o plantão. Conceito: renderização de listas (dados viram opções na tela).
// Por quê: "grupo" segue a ordem dos grupos; "proximidade" usa o GPS. Um modo novo é só mais uma linha aqui.
export const ESTRATEGIA_OPTIONS = [
  { value: "grupo", label: "Grupo por grupo", description: "Termina um grupo e passa para o próximo, na ordem que você escolheu." },
  { value: "proximidade", label: "Mais perto primeiro", description: "Usa o GPS: faz primeiro os locais do bairro onde você está, do mais perto ao mais longe, e depois vai para o bairro mais próximo." },
];

// O que: nome do "bairro" dos clientes cadastrados sem bairro. Conceito: constante. Por quê: eles formam um bloco próprio no roteiro por bairro, em vez de sumirem.
export const SEM_BAIRRO = "SEM BAIRRO";

// O que: até que distância (em linha reta) um cliente pendente conta como "perto do disparo", e quantos nomes mostrar. Conceito: constantes.
// Por quê: 2 km cobre o centro e os bairros vizinhos; 5 nomes cabem na tela do celular sem rolar. Para mudar a regra, só estes dois números.
export const DISPARO_RAIO_METROS = 2000;
export const DISPARO_MAX_PERTO = 5;

// O que: liga/desliga a abertura AUTOMÁTICA do Google Maps ao registrar um disparo que manda parar a ronda (gravíssima). Conceito: constante nomeada.
// Por quê: nesse nível o app já manda "ir agora ao local"; abrindo o trajeto na hora, o vigilante economiza um toque. Para o app só mostrar o aviso, troque true por false.
export const DISPARO_ABRE_MAPA = true;

// O que: estratégia "em branco" (nenhum grupo escolhido = o plantão mostra todos os locais).
// Conceito: objeto usado como valor inicial do estado. Por quê: o painel funciona normalmente mesmo sem estratégia montada.
// soEscolhidos = false significa "todos os locais dos grupos marcados"; true significa "só os endereços que o vigilante escolheu" (ids em "escolhidos"), em qualquer quantidade por grupo.
export const ESTRATEGIA_VAZIA = { grupos: [], modo: "grupo", otimizar: true, soEscolhidos: false, escolhidos: [] };
