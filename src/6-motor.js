/* =====================================================================
   MOTOR DE CLASSIFICAÇÃO (funções puras, sem acesso à interface)
   Índice de confiança = termos do setor mais citado ÷ total de termos
   reconhecidos. É uma proporção de evidências no texto, não uma
   probabilidade estatística de acerto.
   ===================================================================== */
const cfg = {min:0.6, valor:100000};
const norm = s => (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const contem = (t, w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}([^a-z0-9]|$)`).test(t);
const brl = v => "R$ " + Number(v).toLocaleString("pt-BR");

function analisar(titulo, texto){
  const t = norm((titulo||"") + "\n" + (texto||""));
  const porSetor = {};
  for (const [id,s] of Object.entries(SETORES)) porSetor[id] = s.palavras.filter(p=>contem(t,norm(p)));
  const total = Object.values(porSetor).reduce((a,l)=>a+l.length,0);
  const [sugestao, termos] = Object.entries(porSetor).sort((a,b)=>b[1].length-a[1].length)[0];
  const conf = total ? Math.round(termos.length/total*100) : 0;
  let pontos = 0; const motivos = [];
  for (const [w,peso] of URGENCIA) if (contem(t,norm(w))) { pontos += peso; motivos.push({txt:`Menciona “${w}”`, peso}); }
  const vals = [...((titulo||"")+" "+(texto||"")).matchAll(/R\$\s?([\d.]+(?:,\d{2})?)/gi)].map(m=>Number(m[1].replace(/\./g,"").replace(",",".")));
  const valor = vals.length ? Math.max(...vals) : null;
  if (valor && valor >= cfg.valor){ pontos += PESO_VALOR; motivos.push({txt:`Valor de ${brl(valor)} (igual ou acima de ${brl(cfg.valor)})`, peso:PESO_VALOR}); }
  const prio = pontos>=3 ? "Alta" : pontos>=1 ? "Média" : "Normal";
  const semTermos = total===0;
  const revisao = semTermos || termos.length/total < cfg.min;
  return {sugestao: semTermos ? null : sugestao, conf, termos: semTermos ? [] : termos, porSetor, total, revisao, semTermos, prio, pontos, motivos, valor, limite: Math.round(cfg.min*100)};
}

const docsExigidos = setor => setor ? SETORES[setor].documentos : [];
const faltando = p => docsExigidos(p.setor).filter(d=>!p.docs.includes(d));
function situacao(p){
  if (p.concluido) return "Concluído";
  if (!p.setor) return "Aguardando revisão humana";
  return faltando(p).length ? "Pendente de documentação" : "Encaminhado";
}
function motivoRevisao(a){
  if (a.semTermos) return "Nenhum termo das regras de classificação foi reconhecido no texto.";
  return `O índice de ${a.conf}% ficou abaixo do limite de ${a.limite}%: os termos reconhecidos apontam para mais de um setor.`;
}
function justificativa(a){
  if (a.semTermos) return "Sem termos reconhecidos. A classificação depende de um servidor.";
  const outros = Object.entries(a.porSetor).filter(([id,l])=>id!==a.sugestao && l.length).map(([id,l])=>`${SETORES[id].nome} (${l.length})`);
  return `${a.termos.length} de ${a.total} termos reconhecidos indicam ${SETORES[a.sugestao].nome}` + (outros.length ? `; também foram encontrados termos de ${outros.join(", ")}.` : ".");
}
