/* =====================================================================
   DADOS E REGRAS DE NEGÓCIO (configuração)
   Tudo aqui é fictício e existe só nesta sessão do navegador.
   ===================================================================== */
const SETORES = {
  administrativo:{nome:"Administrativo", sigla:"adm", palavras:["servidor","férias","licença","ponto","rh","recursos humanos","aposentadoria","progressão","diária","lotação","frequência"], documentos:["Requerimento assinado","Documento de identificação","Matrícula do servidor"]},
  compras:{nome:"Compras e Contratos", sigla:"com", palavras:["licitação","contrato","compra","fornecedor","pregão","aditivo","dispensa","edital","ata de registro","empenho"], documentos:["Requerimento assinado","Termo de referência","Orçamento / cotação"]},
  fiscal:{nome:"Fiscal", sigla:"fis", palavras:["icms","ipva","itcmd","débito","tributo","restituição","auto de infração","parcelamento","multa","imposto","substituição tributária"], documentos:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"]},
  cadastro:{nome:"Cadastro", sigla:"cad", palavras:["inscrição estadual","cnpj","alteração cadastral","baixa","cadastro","endereço da empresa","sócio","abertura de empresa","reativação"], documentos:["Requerimento assinado","Contrato social","Cartão CNPJ"]}
};
const ORDEM = Object.keys(SETORES);
/* Termos que elevam a prioridade e seus pesos. Valor monetário acima do parâmetro soma 2. */
const URGENCIA = [["liminar",3],["mandado de segurança",3],["decisão judicial",3],["urgente",2],["bloqueio",2],["prazo",1],["vencimento",1]];
const PESO_VALOR = 2;
const TODOS_DOCS = [...new Set(Object.values(SETORES).flatMap(s=>s.documentos))];
const ORIGENS = ["Protocolo presencial","Portal de serviços","E-mail institucional","Ofício de outro órgão"];
const SITUACOES = {
  "Aguardando revisão humana":{cls:"st-rev", ic:"i-pessoa", curto:"Revisão humana"},
  "Pendente de documentação":{cls:"st-pen", ic:"i-doc-alerta", curto:"Pendente de documentação"},
  "Encaminhado":{cls:"st-enc", ic:"i-seta", curto:"Encaminhado"},
  "Concluído":{cls:"st-fim", ic:"i-check", curto:"Concluído"}
};
const EVENTOS = {
  TRIAGEM:"Classificação automática", REVISAO:"Revisão humana", ENCAMINHAMENTO:"Encaminhamento",
  REENCAMINHAMENTO:"Alteração de setor", PENDENCIA:"Pendência identificada", DOCUMENTOS:"Documento recebido",
  CONCLUSAO:"Conclusão", REGRA:"Alteração de regra", DESFEITO:"Ação desfeita", CONTA:"Acesso"
};
const EXEMPLOS = [
  {r:"Férias de servidor", t:"Solicitação de férias", i:"Maria Souza (servidora)", o:0, x:"Venho solicitar o gozo de férias referente ao período aquisitivo 2025/2026. Sou servidor lotado na Gerência de Arrecadação, conforme frequência e ponto anexos.", d:["Requerimento assinado","Documento de identificação","Matrícula do servidor"]},
  {r:"Aditivo de contrato", t:"Aditivo ao contrato de manutenção", i:"Gerência de Logística", o:3, x:"Solicitamos aditivo de prazo ao contrato nº 045/2025 com o fornecedor de manutenção predial, no valor de R$ 180.000,00. O vencimento do contrato ocorre em 10 dias.", d:["Requerimento assinado","Termo de referência"]},
  {r:"Restituição de ICMS", t:"Pedido de restituição de ICMS", i:"Comercial Aracaju Ltda", o:1, x:"A empresa requer restituição de ICMS pago em duplicidade, conforme guia e comprovante de pagamento em anexo.", d:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"]},
  {r:"Liminar sobre IPVA", t:"Cumprimento de liminar - IPVA", i:"José Santos", o:2, x:"Encaminho decisão judicial em mandado de segurança determinando a suspensão da cobrança de IPVA e do débito inscrito do veículo do impetrante.", d:["Requerimento assinado"]},
  {r:"Alteração cadastral", t:"Alteração de endereço da empresa", i:"Padaria Bom Pão ME", o:1, x:"Solicito alteração cadastral da inscrição estadual para atualizar o endereço da empresa e a entrada de novo sócio, conforme contrato social e cartão CNPJ.", d:["Requerimento assinado","Contrato social","Cartão CNPJ"]},
  {r:"Requerimento ambíguo", t:"Solicitação diversa", i:"Distribuidora Litoral Ltda", o:2, x:"Solicito informações sobre o contrato da empresa e a situação do ICMS, além da alteração cadastral pendente.", d:[]}
];
/* Processos já registrados hoje (m = minutos atrás) */
const SEMENTE = [
  {t:"Parcelamento de débito de ICMS", i:"Mercado Siqueira Ltda", o:1, x:"Requer parcelamento do débito de ICMS em 24 parcelas, conforme guia anexa.", d:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"], m:290},
  {t:"Licença-prêmio", i:"Carlos Lima (servidor)", o:0, x:"Solicito licença prêmio. Sou servidor efetivo com lotação na Superintendência.", d:["Requerimento assinado","Documento de identificação","Matrícula do servidor"], m:235},
  {t:"Pregão para notebooks", i:"Gerência de TI", o:3, x:"Abertura de pregão eletrônico para compra de 80 notebooks, valor estimado de R$ 320.000,00, conforme termo de referência e cotação.", d:["Requerimento assinado","Termo de referência","Orçamento / cotação"], m:200},
  {t:"Baixa de inscrição estadual", i:"Ateliê Costa ME", o:1, x:"Solicito a baixa da inscrição estadual por encerramento das atividades.", d:["Requerimento assinado","Contrato social"], m:170},
  {t:"Auto de infração - defesa urgente", i:"Transportes Nordeste SA", o:0, x:"Apresento defesa contra auto de infração de ICMS no valor de R$ 410.000,00. Prazo para defesa vence amanhã. Urgente.", d:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"], m:125},
  {t:"Abertura de empresa", i:"Doces da Vó Ltda", o:1, x:"Solicito inscrição estadual para abertura de empresa no ramo alimentício, conforme contrato social e cartão CNPJ.", d:["Requerimento assinado","Contrato social","Cartão CNPJ"], m:110},
  {t:"Pedido de informações", i:"Escritório Contábil Alfa", o:2, x:"Gostaria de orientação sobre o procedimento correto para o meu cliente.", d:["Requerimento assinado"], m:70},
  {t:"Restituição de IPVA", i:"Ana Paula Rocha", o:1, x:"Requer restituição de IPVA pago indevidamente após venda do veículo.", d:["Requerimento assinado","Documento de identificação"], m:40},
  {t:"Diárias de viagem", i:"Roberto Alves (servidor)", o:0, x:"Solicito pagamento de diária referente a viagem a serviço. Sou servidor lotado em Itabaiana.", d:["Requerimento assinado","Documento de identificação","Matrícula do servidor"], m:15}
];
/* Fila da simulação de novas entradas */
const CHEGADAS = [
  {t:"Reativação de inscrição estadual", i:"Oficina Silva ME", o:1, x:"Solicito a reativação da inscrição estadual, conforme contrato social e cartão CNPJ atualizados.", d:["Requerimento assinado","Contrato social","Cartão CNPJ"]},
  {t:"Multa por atraso de ICMS", i:"Farmácia Popular do Bairro", o:1, x:"Contesto a multa aplicada por atraso no recolhimento do ICMS, conforme guia de pagamento.", d:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"]},
  {t:"Progressão funcional", i:"Lúcia Menezes (servidora)", o:0, x:"Requeiro progressão funcional. Sou servidora lotada na Diretoria de Fiscalização.", d:["Requerimento assinado","Documento de identificação"]},
  {t:"Dispensa de licitação", i:"Gerência Administrativa", o:3, x:"Solicitamos dispensa de licitação para compra emergencial de material de escritório, conforme cotação.", d:["Requerimento assinado","Orçamento / cotação"]},
  {t:"Bloqueio de conta - urgente", i:"Construtora Mar Azul Ltda", o:2, x:"Pedido urgente de revisão de débito de ICMS que gerou bloqueio de conta da empresa.", d:["Requerimento assinado","Documento de identificação","Comprovante de pagamento ou guia"]},
  {t:"Pedido de orientação", i:"Associação Comercial", o:2, x:"Gostaríamos de agendar uma reunião para esclarecer dúvidas gerais dos associados.", d:["Requerimento assinado"]},
  {t:"Alteração de sócio", i:"Tech Sergipe Ltda", o:1, x:"Solicito alteração cadastral pela saída de sócio, conforme contrato social.", d:["Requerimento assinado","Contrato social"]},
  {t:"Aposentadoria", i:"Paulo Andrade (servidor)", o:0, x:"Requeiro aposentadoria voluntária. Sou servidor efetivo, conforme frequência anexa.", d:["Requerimento assinado","Documento de identificação","Matrícula do servidor"]},
  {t:"ITCMD sobre herança", i:"Família Oliveira", o:0, x:"Requer cálculo do ITCMD sobre imóvel recebido por herança, no valor de R$ 250.000,00.", d:["Requerimento assinado","Documento de identificação"]},
  {t:"Edital de pregão de limpeza", i:"Gerência de Logística", o:3, x:"Encaminho minuta de edital de pregão para contratação de fornecedor de limpeza, com termo de referência e cotação.", d:["Requerimento assinado","Termo de referência","Orçamento / cotação"]}
];
