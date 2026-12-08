/* =====================================================================
   ESTADO DA APLICAÇÃO E OPERAÇÕES
   Toda mudança de processo passa por aqui e gera registro de auditoria.
   Não há backend: os dados vivem na memória desta aba.
   ===================================================================== */
const processos = [], auditoria = [];
const usuarios = [{nome:"Equipe Squad 8", sigla:"S8", email:"squad8@exemplo.gov.br", perfil:"Gestor", setor:"Todos os setores"}];
let usuario = usuarios[0];
let seq = 1, seqAud = 1;
const ANO = new Date().getFullYear();
const numeroDe = n => `SEFAZ-${ANO}-${String(n).padStart(5,"0")}`;
const responsavel = () => usuario ? usuario.nome : "Sistema";

function registrarAud(acao, p, extra = {}, quando = new Date()){
  auditoria.unshift({id:seqAud++, quando, acao, num:p?p.numero:null, pid:p?p.id:null, resp:extra.resp || responsavel(), origem:extra.origem || "Servidor",
    setor:p ? (p.setor || null) : (extra.setor || null), situacao:p ? situacao(p) : null, antes:extra.antes ?? null, depois:extra.depois ?? null, detalhe:extra.detalhe || "", just:extra.just || ""});
}
function hist(p, txt, pub, quando = new Date()){ p.hist.push({quando, txt, pub}); }

/* Registro de um novo processo + classificação automática */
function registrar(e, quando = new Date()){
  const a = analisar(e.t, e.x);
  const p = {id:seq, numero:numeroDe(seq), titulo:e.t || "Requerimento sem título", interessado:e.i || "Não informado", origem:ORIGENS[e.o ?? 0] || e.origem || ORIGENS[0],
    texto:e.x || "", docs:[...(e.d||[])], recebido:quando, analise:a, setor: a.revisao ? null : a.sugestao, decisao: a.revisao ? "pendente" : "automatica",
    revisor:null, justRevisao:"", concluido:false, hist:[]};
  seq++;
  hist(p, "Processo recebido", true, quando);
  hist(p, "Requerimento analisado", true, quando);
  processos.push(p);
  if (a.revisao){
    hist(p, "Encaminhado para revisão humana", false, quando);
    hist(p, "Em análise para definição do setor responsável", true, quando);
    registrarAud("TRIAGEM", p, {origem:"Automática", resp:"Classificação automática", depois:"Revisão humana", detalhe:`${motivoRevisao(a)}${a.sugestao ? ` Sugestão: ${SETORES[a.sugestao].nome}.` : ""} Prioridade ${a.prio.toLowerCase()}.`}, quando);
  } else {
    hist(p, `Processo classificado para o setor ${SETORES[p.setor].nome}`, true, quando);
    registrarAud("TRIAGEM", p, {origem:"Automática", resp:"Classificação automática", depois:SETORES[p.setor].nome, detalhe:`Índice de confiança ${a.conf}%. Prioridade ${a.prio.toLowerCase()}.`}, quando);
    aposDefinirSetor(p, quando, "Automática", "Classificação automática");
  }
  return p;
}
/* Depois que o setor é definido: encaminha ou registra a pendência documental */
function aposDefinirSetor(p, quando = new Date(), origem = "Servidor", resp){
  const fal = faltando(p);
  if (fal.length){
    hist(p, `Aguardando documentação: ${fal.join(", ")}`, true, quando);
    registrarAud("PENDENCIA", p, {origem, resp, detalhe:`Documentos ausentes: ${fal.join(", ")}.`}, quando);
  } else {
    hist(p, `Encaminhado ao setor ${SETORES[p.setor].nome}`, true, quando);
    registrarAud("ENCAMINHAMENTO", p, {origem, resp, depois:SETORES[p.setor].nome, detalhe:"Documentação completa."}, quando);
  }
}
/* Revisão humana: servidor define o setor de um processo abaixo do limite */
function revisar(p, setor, just){
  const sug = p.analise.sugestao;
  p.setor = setor; p.decisao = "humana"; p.revisor = responsavel(); p.justRevisao = just;
  hist(p, `Revisão humana: setor definido como ${SETORES[setor].nome} por ${p.revisor}`, false);
  hist(p, `Setor responsável definido: ${SETORES[setor].nome}`, true);
  registrarAud("REVISAO", p, {antes: sug ? `Sugerido: ${SETORES[sug].nome}` : "Sem sugestão", depois:SETORES[setor].nome, detalhe:`Classificação inicial preservada (índice ${p.analise.conf}%).`, just});
  aposDefinirSetor(p);
}
/* Reencaminhamento entre setores */
function mover(p, setor, just){
  const antes = SETORES[p.setor].nome;
  p.setor = setor;
  hist(p, `Reencaminhado de ${antes} para ${SETORES[setor].nome}`, false);
  hist(p, `Processo transferido para o setor ${SETORES[setor].nome}`, true);
  registrarAud("REENCAMINHAMENTO", p, {antes, depois:SETORES[setor].nome, just});
  const fal = faltando(p);
  if (fal.length) registrarAud("PENDENCIA", p, {detalhe:`Documentos exigidos pelo novo setor ausentes: ${fal.join(", ")}.`});
}
function marcarDoc(p, doc, via){
  const tinha = p.docs.includes(doc), antes = situacao(p);
  if (tinha) p.docs = p.docs.filter(d=>d!==doc); else p.docs.push(doc);
  if (!tinha){
    hist(p, `Documento recebido: ${doc}`, true);
    registrarAud("DOCUMENTOS", p, {origem: via ? "Contribuinte" : "Servidor", resp: via ? "Contribuinte (consulta pública)" : undefined, detalhe:doc});
    if (antes!=="Encaminhado" && situacao(p)==="Encaminhado"){ hist(p, `Encaminhado ao setor ${SETORES[p.setor].nome}`, true); registrarAud("ENCAMINHAMENTO", p, {depois:SETORES[p.setor].nome, detalhe:"Documentação completa."}); }
  } else {
    hist(p, `Documento desmarcado: ${doc}`, false);
    registrarAud("DOCUMENTOS", p, {detalhe:`${doc} desmarcado`, antes:"Recebido", depois:"Ausente"});
  }
}
function concluir(p){
  p.concluido = true;
  hist(p, "Processo concluído", true);
  registrarAud("CONCLUSAO", p, {antes:"Encaminhado", depois:"Concluído"});
}
/* Fotografia para desfazer: restaura o processo e registra a reversão */
const foto = ps => ps.map(p=>({p, s:{setor:p.setor, decisao:p.decisao, revisor:p.revisor, justRevisao:p.justRevisao, concluido:p.concluido, docs:[...p.docs], hist:p.hist.length}}));
const restaurar = fs => fs.forEach(({p,s})=>{ Object.assign(p,{setor:s.setor, decisao:s.decisao, revisor:s.revisor, justRevisao:s.justRevisao, concluido:s.concluido, docs:s.docs}); p.hist.length = s.hist; });

/* Carga inicial: processos fictícios já recebidos hoje */
(function semear(){
  const agora = Date.now();
  SEMENTE.forEach(e=>registrar(e, new Date(agora - e.m*60000)));
  const lic = processos.find(p=>p.titulo==="Licença-prêmio");
  if (lic){ const q = new Date(agora-60*60000); lic.concluido = true; hist(lic, "Processo concluído", true, q); registrarAud("CONCLUSAO", lic, {resp:"Equipe Squad 8", antes:"Encaminhado", depois:"Concluído"}, q); }
  auditoria.sort((a,b)=>b.quando-a.quando || b.id-a.id);
})();
