// O que: clientes de EXEMPLO para conhecer o painel. Todos os nomes são fictícios; as ruas existem em Porto Alegre só para o mapa funcionar.
// Conceito: dados separados da interface (array de objetos simples). Por quê: o botão "Carregar clientes de exemplo" lê esta lista; para criar outro cenário, basta editá-la.
// Cada item usa os mesmos campos do cadastro (ver createClient em utils/clientFactory.js). "plano" define quantas visitas o cliente exige (ver PLANOS em constants.js).
export const CLIENTES_EXEMPLO = [
  // ---- Região Norte (N1, N2)
  { grupo: "N1", plano: "VIP 1", name: "MERCADO EXEMPLO NORTE", address: "AVENIDA FARRAPOS, 2100", bairro: "NAVEGANTES", turno: "NOITE" },
  { grupo: "N1", plano: "VIP 2", name: "OFICINA MODELO", address: "AVENIDA SERTORIO, 2010", bairro: "NAVEGANTES", turno: "NOITE" },
  { grupo: "N1", plano: "VIP 3", name: "CONDOMINIO RESIDENCIAL MODELO", address: "AVENIDA SAO PAULO, 1500", bairro: "SÃO GERALDO", turno: "DIA E NOITE" },
  { grupo: "N1", plano: "MASTER", name: "LOJA EXEMPLO DE CALCADOS", address: "RUA SANTOS DUMONT, 1800", bairro: "SÃO GERALDO", turno: "NOITE" },
  { grupo: "N1", plano: "PLUS", name: "PADARIA EXEMPLO", address: "RUA VOLUNTARIOS DA PATRIA, 2000", bairro: "FLORESTA", turno: "NOITE" },
  { grupo: "N2", plano: "VIP 1", name: "DISTRIBUIDORA MODELO", address: "AVENIDA ASSIS BRASIL, 6500", bairro: "SARANDI", turno: "NOITE" },
  { grupo: "N2", plano: "VIP 4", name: "CLINICA EXEMPLO", address: "AVENIDA A.J RENNER, 900", bairro: "HUMAITÁ", turno: null },
  // ---- Região Central (C1, C2)
  { grupo: "C1", plano: "VIP 1", name: "ESCRITORIO EXEMPLO DE ADVOCACIA", address: "RUA DOS ANDRADAS, 1000", bairro: "CENTRO HISTÓRICO", turno: "NOITE" },
  { grupo: "C1", plano: "VIP 2", name: "PAPELARIA MODELO", address: "AVENIDA BORGES DE MEDEIROS, 700", bairro: "CENTRO HISTÓRICO", turno: "NOITE" },
  { grupo: "C1", plano: "VIP 3", name: "COOPERATIVA EXEMPLO", address: "RUA RIACHUELO, 500", bairro: "CENTRO HISTÓRICO", turno: "DIA E NOITE" },
  { grupo: "C1", plano: "MASTER", name: "HOTEL EXEMPLO", address: "AVENIDA JOAO PESSOA, 800", bairro: "CIDADE BAIXA", turno: "NOITE" },
  { grupo: "C2", plano: "VIP 1", name: "RESTAURANTE MODELO", address: "AVENIDA OSVALDO ARANHA, 1000", bairro: "BOM FIM", turno: "NOITE" },
  { grupo: "C2", plano: "PLUS", name: "ACADEMIA EXEMPLO", address: "RUA FELIPE CAMARAO, 400", bairro: "BOM FIM", turno: null },
  { grupo: "C2", plano: "VIP 2", name: "FARMACIA EXEMPLO", address: "AVENIDA GETULIO VARGAS, 600", bairro: "MENINO DEUS", turno: "NOITE" },
  // ---- Região Sul (S3)
  { grupo: "S3", plano: "VIP 2", name: "COLEGIO EXEMPLO", address: "AVENIDA WENCESLAU ESCOBAR, 1200", bairro: "TRISTEZA", turno: "NOITE" },
  { grupo: "S3", plano: "MASTER", name: "SUPERMERCADO MODELO", address: "AVENIDA CAVALHADA, 2500", bairro: "CAVALHADA", turno: "NOITE" },
];
