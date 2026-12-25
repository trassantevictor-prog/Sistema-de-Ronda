# Sistema de Ronda

Painel web para planejar e acompanhar a **ronda de um vigilante** durante o plantão: clientes por grupo e bairro, rotas, cronômetros, comprovantes, disparos de alarme e avisos por voz.

> **Projeto de estudo.** Foi feito para aprender React na prática: todo o código tem comentários no formato
> **O que** (o que a linha faz) • **Conceito** (qual conceito do React ou do JavaScript) • **Por quê** (como isso resolve o problema do painel).
>
> Todos os clientes, nomes e endereços desta versão são **fictícios**, criados só para demonstração. Os nomes dos planos (VIP, MASTER, PLUS) são exemplos.

| Painel do plantão | Roteiro por bairro | Disparo de alarme |
| --- | --- | --- |
| ![Painel do plantão](docs/02-painel.png) | ![Roteiro por bairro](docs/03-roteiro-bairro.png) | ![Disparo com clientes perto](docs/04-disparo.png) |

## Funcionalidades

- **Conta e dados protegidos:** login e cadastro com Supabase Auth; cada usuário só enxerga os próprios dados (RLS).
- **Plantão com GPS:** início e fim do plantão, posição atual e distância percorrida.
- **Estratégia do plantão:** escolher quantos grupos entram na noite, em que ordem, e se vale todos os locais ou só os escolhidos.
  - *Grupo por grupo:* termina um grupo e passa para o próximo.
  - *Mais perto primeiro (por bairro):* faz os pendentes do bairro onde você está, do mais perto ao mais longe, e depois segue para o bairro mais próximo.
- **Tela única do plantão:** durante o plantão aparecem só a **próxima parada** e as voltas a retornar; os cards de todos os clientes ficam em "Ver todos os locais".
- **Rotas:** próxima parada, rota de todos os grupos na ordem e rota por grupo, abertas no Google Maps (tudo pela estratégia do plantão).
- **Visitas:** o botão **Cheguei** registra a chegada num toque só (comprovante em foto, papel ou vídeo) e já liga o cronômetro de 1h30 da próxima volta, com alerta. Um botão **Desfazer** fica 20 segundos na tela para corrigir um toque errado. Também há abatimento por colega e histórico.
- **Clientes:** cadastrar, **editar** (nome, endereço, grupo, plano e observações) e excluir.
- **Planos:** metas de visitas por ronda ou por semana; o ciclo de passagens fecha e recomeça sozinho.
- **Disparos de alarme:** níveis de urgência, alerta de tela cheia no mais grave, e lista dos **clientes pendentes perto do disparo** — também falada em voz alta.
- **Avisos** por tela, som e voz (configuráveis).

## Tecnologias

React 18 • Vite 5 • JavaScript e CSS puros (sem Tailwind e sem biblioteca de interface) • Supabase (Auth, Postgres, RLS) •
OpenStreetMap/Nominatim (coordenadas dos endereços) • links de rota do Google Maps • Web Speech API • Geolocation API.

## Como rodar

Precisa do Node.js 18 ou superior (`node -v` mostra a versão) e de uma conta gratuita no [Supabase](https://supabase.com).

1. Baixe o projeto e instale as dependências:

   ```bash
   git clone <endereço-deste-repositório>
   cd <pasta-do-projeto>
   npm install
   ```

2. No Supabase, crie um projeto. Em **SQL Editor**, cole e rode o arquivo [`supabase/schema.sql`](supabase/schema.sql) (cria as tabelas e as regras de segurança).
3. Copie `.env.example` para `.env` e preencha com a URL e a chave `anon` do projeto (**Project Settings > API**).
4. Rode:

   ```bash
   npm run dev      # abre o servidor; use o endereço que aparecer (http://localhost:5173)
   ```

5. Crie uma conta na tela de login. Com o roteiro vazio, use **Carregar clientes de exemplo**.

Para testar no celular na mesma rede: `npm run dev -- --host` e abra o endereço de rede no celular
(o GPS do navegador só funciona em `localhost` ou `https`).

## Como funciona o "Mais perto primeiro" por bairro

1. A posição do GPS decide o **bairro atual**: o do cliente pendente mais próximo (ou o bairro escolhido à mão em "Estou no bairro").
2. Dentro do bairro, segue sempre para o pendente mais próximo do ponto atual (vizinho mais próximo).
3. Quando o bairro acaba, passa para o bairro do pendente mais próximo e repete.

Tudo isso é calculado a cada renderização por uma função pura (`ordenarPorBairro`, em `src/utils/proximidade.js`), então a lista acompanha o GPS e nunca fica desatualizada.
As coordenadas dos endereços são descobertas em segundo plano (`useCoordenadas`) e guardadas no navegador.

## Mapa dos arquivos

| Pasta / arquivo | Para quê | Conceitos principais |
| --- | --- | --- |
| `index.html` | Página com a `<div id="root">` | Single Page Application |
| `src/main.jsx` | Liga o React ao HTML | `createRoot`, `StrictMode` |
| `src/App.jsx` | Monta o painel inteiro | composição, estado levantado, props |
| `src/components/` | Pedaços da tela | JSX, props, `children`, listas com `key`, renderização condicional, inputs controlados |
| `src/hooks/` | Lógica reutilizável | `useState`, `useEffect` (com limpeza), `useRef`, `useCallback`, Custom Hooks |
| `src/utils/` | Funções puras (sem React) | funções puras, imutabilidade, `async/await` |
| `src/data/` e `src/constants.js` | Dados e números fixos (clientes de exemplo, níveis de urgência) | dados separados da interface |
| `supabase/schema.sql` | Tabelas e regras de segurança do banco | Postgres, RLS |
| `src/index.css` | Visual (tema escuro) | `className` |

## Ordem sugerida de estudo

1. `src/constants.js` e `src/utils/` — JavaScript puro, sem React.
2. `src/components/Toasts.jsx`, `StatsCards.jsx`, `SettingsPanel.jsx` — props, `.map` com `key`, input controlado.
3. `src/hooks/useNow.js` e `useLocalStorage.js` — `useState` e `useEffect` com limpeza.
4. `src/components/ClientCard.jsx`, `Modal.jsx`, `ArrivalModal.jsx`, `ClientFormModal.jsx` — renderização condicional, `children`, estado local.
5. `src/hooks/useAlerts.js`, `useRonda.js`, `useShift.js`, `useCoordenadas.js` — Hooks próprios, `useCallback`, `useRef`, `async/await`.
6. `src/utils/proximidade.js` e `estrategia.js` — regras do roteiro por bairro e da estratégia, como funções puras.
7. `src/App.jsx` — como tudo se encaixa.

## Segurança

O app roda no navegador, então a proteção dos dados está no **banco** e nos **cabeçalhos HTTP**, não em esconder código:

- **Chaves:** o app só usa a chave pública (`anon`) do Supabase, lida de variáveis de ambiente; `.env` está no `.gitignore` e nunca foi commitado. Nenhuma chave secreta (`service_role`) é usada ou necessária.
- **RLS (segurança em nível de linha):** em `supabase/schema.sql`, cada linha tem um dono (`user_id`) e cada pessoa só lê e altera as próprias linhas. `supabase/endurecer_seguranca.sql` (para bancos já criados) garante que a visita só entra em local do próprio usuário, limita o tamanho dos campos no servidor e tira o acesso do visitante sem login; `supabase/verificar_seguranca.sql` confere tudo sem alterar nada.
- **Consultas:** o `supabase-js` envia parâmetros separados (nada de montar SQL com texto do usuário) e o app pede só as colunas que usa, não `select("*")`.
- **Entradas e URLs:** campos de texto com limite de tamanho; links do Google Maps e do OpenStreetMap montados com `URLSearchParams`/`encodeURIComponent`; nenhum `innerHTML` (o React escapa o texto).
- **Cabeçalhos (`vercel.json`):** política de segurança de conteúdo (CSP) que só permite scripts do próprio site e conexões com o Supabase e o OpenStreetMap, proibição de ser aberto dentro de outro site (`frame-ancestors`), `nosniff`, HTTPS forçado e permissões do navegador reduzidas ao necessário (GPS).
- **Senhas:** guardadas com hash pelo Supabase Auth; o app nunca as armazena.

## Limitações e próximos passos

- As coordenadas vêm do serviço gratuito do OpenStreetMap (1 consulta por segundo) e ficam só no navegador; a 1ª vez com muitos endereços leva alguns segundos. Próximo passo: guardar latitude e longitude no banco.
- As distâncias de proximidade são em linha reta; o Google Maps calcula o caminho real.
- Os disparos de alarme ficam salvos só no aparelho; sincronizar pelo banco é um próximo passo.
- Ainda não há testes automatizados nem ESLint no projeto; são os próximos passos.
