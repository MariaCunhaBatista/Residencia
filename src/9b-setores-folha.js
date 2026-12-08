/* =====================================================================
   TELA: SETORES (quadro operacional)
   A posição do cartão só muda depois da confirmação e da operação concluída.
   ===================================================================== */
const fq = {sit:"", alta:false, concl:false};
const sel = new Set();
const COLS = [["revisao"], ...ORDEM.map(id=>[id])];
function cartao(p){
  const st = situacao(p);
  return `<article class="cart${p.concluido?" fim":""}${sel.has(p.id)?" marcado":""}" draggable="${!p.concluido}" data-abrir="${p.id}" data-id="${p.id}" tabindex="0" aria-label="${esc(p.numero)}, ${esc(p.titulo)}, ${esc(st)}, prioridade ${p.analise.prio}">
    ${p.concluido ? "" : `<button type="button" class="sel" data-sel="${p.id}" aria-pressed="${sel.has(p.id)}" aria-label="Selecionar ${esc(p.numero)}">${ico("i-check")}</button>`}
    <div class="cart-l1"><span class="cart-num">${esc(p.numero)}</span></div>
    <h3>${esc(p.titulo)}</h3>
    <div class="cart-l3">${tagSituacao(p, SITUACOES[st].curto)}${tagPrio(p.analise.prio)}</div>
    <span class="cart-t" title="Entrada às ${hora(p.recebido)}">${ico("i-relogio")}Entrada ${hora(p.recebido)}${p.concluido ? "" : ` · aguardando ${decorrido(p.recebido).replace("há ","")}`}</span>
  </article>`;
}
function rQuadro(){
  const q = norm($("qBusca").value), ab = abertos();
  const nSit = {"":ab.length, enc:porSit(ab,"Encaminhado").length, pen:porSit(ab,"Pendente de documentação").length, rev:porSit(ab,"Aguardando revisão humana").length};
  $("segQuadro").innerHTML = [["","Todas"],["enc","Encaminhados"],["pen","Pendentes"],["rev","Revisão humana"]].map(([v,t])=>`<button type="button" data-qsit="${v}" aria-pressed="${fq.sit===v}">${t}<span class="n">${nSit[v]}</span></button>`).join("");
  $("fAlta").setAttribute("aria-pressed", fq.alta); $("fConcl").setAttribute("aria-pressed", fq.concl);
  const mapa = {enc:"Encaminhado", pen:"Pendente de documentação", rev:"Aguardando revisão humana"};
  $("quadro").classList.toggle("selecionando", sel.size>0);
  $("quadro").innerHTML = COLS.map(([id])=>{
    const doSetor = processos.filter(p=>id==="revisao" ? !p.setor : p.setor===id);
    const lista = doSetor.filter(p=>(fq.concl || !p.concluido) && (!fq.alta || p.analise.prio==="Alta") && (!fq.sit || situacao(p)===mapa[fq.sit])
      && (!q || norm(`${p.numero} ${p.titulo} ${p.interessado}`).includes(q))).sort((a,b)=>(a.concluido-b.concluido) || ordenarPrio(a,b));
    const ab2 = doSetor.filter(p=>!p.concluido);
    if (id==="revisao") return `<section class="col fila-rev" data-col="revisao" aria-label="Aguardando revisão humana">
      <header class="col-cab"><h2><span class="setor c-rev">Revisão humana</span><span class="cont">${ab2.length}</span></h2><p class="col-stats">Aguardam definição de setor</p></header>
      <div class="col-corpo">${lista.map(cartao).join("") || `<p class="col-vazia">${q||fq.sit||fq.alta ? "Nenhum processo com esses filtros." : "Nenhum processo aguardando revisão."}</p>`}</div></section>`;
    const s = SETORES[id];
    return `<section class="col" data-col="${id}" aria-label="${esc(s.nome)}">
      <header class="col-cab"><h2><span class="setor c-${s.sigla}">${esc(s.nome)}</span><span class="cont" title="Processos em aberto">${ab2.length}</span></h2>
        <p class="col-stats"><span title="Encaminhados, aguardando atendimento"><b>${porSit(ab2,"Encaminhado").length}</b> na fila</span><span title="Pendentes de documentação"><b>${porSit(ab2,"Pendente de documentação").length}</b> ${porSit(ab2,"Pendente de documentação").length===1?"pendente":"pendentes"}</span><span class="${ab2.some(p=>p.analise.prio==="Alta")?"alta":""}" title="Prioridade alta"><b>${ab2.filter(p=>p.analise.prio==="Alta").length}</b> alta</span></p></header>
      <div class="col-corpo">${lista.map(cartao).join("") || `<p class="col-vazia">${q||fq.sit||fq.alta ? "Nenhum processo com esses filtros." : "Nenhum processo neste setor."}</p>`}</div></section>`;
  }).join("");
  rSel();
}
function rSel(){
  [...sel].forEach(id=>{ const p = processos.find(x=>x.id===id); if (!p || p.concluido) sel.delete(id); });
  const bar = $("selbar"); bar.hidden = !(sel.size && telaAtual==="setores");
  bar.innerHTML = `<b>${pl(sel.size,"processo selecionado","processos selecionados")}</b><span style="opacity:.8;font-size:13px">Reencaminhar para:</span>${ORDEM.map(id=>`<button type="button" data-mvsel="${id}">${esc(SETORES[id].nome)}</button>`).join("")}<button type="button" id="selLimpar">Limpar seleção</button>`;
}
$("segQuadro").addEventListener("click", e=>{ const b = e.target.closest("[data-qsit]"); if (!b) return; fq.sit = b.dataset.qsit; rQuadro(); });
$("fAlta").addEventListener("click", ()=>{ fq.alta = !fq.alta; rQuadro(); });
$("fConcl").addEventListener("click", ()=>{ fq.concl = !fq.concl; rQuadro(); });
$("qBusca").addEventListener("input", rQuadro);

/* Reencaminhamento e revisão com confirmação, auditoria e opção de desfazer */
async function solicitarMovimento(ps, setor){
  ps = ps.filter(p=>!p.concluido && p.setor!==setor);
  if (!ps.length) return false;
  const semSetor = ps.filter(p=>!p.setor), nome = SETORES[setor].nome;
  const exigeJust = semSetor.length>0;
  const lista = ps.length===1 ? `<span class="mono">${esc(ps[0].numero)}</span> (${esc(ps[0].titulo)})` : pl(ps.length,"processo","processos");
  const origem = ps.length===1 ? (ps[0].setor ? `de <b>${esc(SETORES[ps[0].setor].nome)}</b> ` : "da <b>revisão humana</b> ") : "";
  const docsNovos = docsExigidos(setor);
  const r = await confirmar({
    titulo: exigeJust ? "Confirmar revisão e encaminhamento" : "Confirmar reencaminhamento",
    ok: exigeJust ? "Confirmar encaminhamento" : "Reencaminhar",
    corpo:`<p>Mover ${lista} ${origem}para <b>${esc(nome)}</b>.</p>
      ${exigeJust ? `<div class="aviso aviso-atencao">${ico("i-info")}<span>${semSetor.length===1 ? "Este processo" : `${semSetor.length} processos`} aguardava revisão humana. A decisão será registrada como revisão, com a classificação inicial preservada.</span></div>` : ""}
      <p class="t-meta">Documentos exigidos por ${esc(nome)}: ${esc(docsNovos.join(", "))}.</p>
      <div class="campo"><label class="rotulo" for="dlgJust">Justificativa${exigeJust ? "" : ` <span class="opc">(opcional)</span>`}</label><textarea class="ctl" id="dlgJust" name="just" rows="3"></textarea><p class="erro-campo" id="dlgErro" hidden></p></div>`,
    validar: fd => exigeJust && String(fd.get("just")||"").trim().length < 10 ? "Registre a justificativa da revisão (mínimo de 10 caracteres)." : ""
  });
  if (!r) return false;
  const just = String(r.just||"").trim(), fs = foto(ps);
  ps.forEach(p=> p.setor ? mover(p, setor, just) : revisar(p, setor, just));
  sel.clear(); atualizar();
  avisar(ps.length===1 ? `${ps[0].numero} encaminhado para ${nome}.` : `${ps.length} processos encaminhados para ${nome}.`, ()=>{
    restaurar(fs); fs.forEach(({p})=>registrarAud("DESFEITO", p, {detalhe:`Encaminhamento para ${nome} desfeito.`})); atualizar(); avisar("Movimentação desfeita e registrada na auditoria.");
  });
  return true;
}
/* Arrastar e soltar */
let arrastado = null;
const limparDrag = () => { $$(".vaga").forEach(v=>v.remove()); $$(".col.sobre,.col.nega").forEach(c=>c.classList.remove("sobre","nega")); $$(".col-dica").forEach(c=>c.remove()); $$(".arrastando").forEach(c=>c.classList.remove("arrastando")); };
$("quadro").addEventListener("dragstart", e=>{ const c = e.target.closest(".cart"); if (!c) return; arrastado = Number(c.dataset.id); e.dataTransfer.setData("text/plain", c.dataset.id); e.dataTransfer.effectAllowed = "move"; requestAnimationFrame(()=>c.classList.add("arrastando")); });
$("quadro").addEventListener("dragend", ()=>{ arrastado = null; limparDrag(); });
$("quadro").addEventListener("dragover", e=>{
  const col = e.target.closest(".col"); if (!col || arrastado===null) return;
  const p = processos.find(x=>x.id===arrastado); if (!p || p.setor===col.dataset.col || (!p.setor && col.dataset.col==="revisao")) return;
  if (col.dataset.col==="revisao"){ if (!col.classList.contains("nega")){ limparDrag(); col.classList.add("nega"); col.insertAdjacentHTML("beforeend", `<p class="col-dica">A fila de revisão recebe apenas processos abaixo do limite. Solte em um setor.</p>`); } return; }
  e.preventDefault(); e.dataTransfer.dropEffect = "move";
  if (!col.classList.contains("sobre")){ limparDrag(); $(`quadro`).querySelector(`.cart[data-id="${arrastado}"]`)?.classList.add("arrastando"); col.classList.add("sobre"); const v = document.createElement("div"); v.className = "vaga"; v.setAttribute("aria-hidden","true"); col.querySelector(".col-corpo").prepend(v); }
});
$("quadro").addEventListener("dragleave", e=>{ const col = e.target.closest(".col"); if (col && !col.contains(e.relatedTarget)){ col.classList.remove("sobre","nega"); col.querySelector(".vaga")?.remove(); col.querySelector(".col-dica")?.remove(); } });
$("quadro").addEventListener("drop", e=>{ const col = e.target.closest(".col"); if (!col) return; e.preventDefault(); const p = processos.find(x=>x.id===Number(e.dataTransfer.getData("text/plain"))); limparDrag(); if (p && col.dataset.col!=="revisao") solicitarMovimento([p], col.dataset.col); });
$("selbar").addEventListener("click", e=>{
  if (e.target.closest("#selLimpar")){ sel.clear(); rQuadro(); return; }
  const b = e.target.closest("[data-mvsel]"); if (b) solicitarMovimento(processos.filter(p=>sel.has(p.id)), b.dataset.mvsel);
});

/* =====================================================================
   FOLHA DE DETALHE DO PROCESSO
   ===================================================================== */
let abertoId = null, focoAntes = null;
function abrir(id){
  const p = processos.find(x=>x.id===Number(id)); if (!p) return;
  abertoId = p.id; focoAntes = document.activeElement; fecharMenus();
  rFolha(p); $("veu").classList.add("ab"); $("folha").classList.add("ab"); $("folha").setAttribute("aria-hidden","false");
  [$("app"), $("publico")].forEach(el=>el.inert = true);
  setTimeout(()=>$("fFechar")?.focus(), 40);
}
function fechar(){
  abertoId = null; [$("app"), $("publico")].forEach(el=>el.inert = false);
  $("veu").classList.remove("ab"); $("folha").classList.remove("ab"); $("folha").setAttribute("aria-hidden","true");
  focoAntes?.focus?.();
}
function rFolha(p){
  const a = p.analise, st = situacao(p), fal = faltando(p);
  const decisao = p.decisao==="automatica" ? "Classificação automática" : p.decisao==="humana" ? `Revisão humana por ${p.revisor}` : "Aguardando revisão humana";
  $("folha").innerHTML = `
    <div class="folha-cab"><div style="flex:1"><p class="mono t-meta">${esc(p.numero)}</p><h2 id="fTit">${esc(p.titulo)}</h2></div><button class="btn btn-fantasma btn-ic" type="button" id="fFechar" aria-label="Fechar detalhes">${ico("i-x","ic-18")}</button></div>
    <div class="folha-corpo">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${tagSituacao(p)}${tagPrio(a.prio)}<span class="t-meta">Recebido em ${dataHora(p.recebido)} · ${esc(p.origem)}</span></div>
      <section class="folha-sec"><h3>Classificação</h3><dl class="defs">
        <div><dt>Decisão</dt><dd>${esc(decisao)}</dd></div>
        <div><dt>Setor responsável</dt><dd>${p.setor ? tagSetor(p.setor) : `<span class="setor c-rev">A definir</span>`}</dd></div>
        <div><dt>Setor sugerido</dt><dd>${a.sugestao ? esc(SETORES[a.sugestao].nome) : "Sem sugestão"}</dd></div>
        <div><dt>Índice de confiança</dt><dd style="width:100%">${confianca(a, true, p.decisao==="humana")}</dd></div>
        <div><dt>Termos identificados</dt><dd>${a.termos.length ? `<span class="termos">${a.termos.map(t=>`<span class="termo">${esc(t)}</span>`).join("")}</span>` : "Nenhum"}</dd></div>
        ${p.justRevisao ? `<div><dt>Justificativa da revisão</dt><dd>${esc(p.justRevisao)}</dd></div>` : ""}</dl></section>
      ${p.concluido ? "" : `<section class="folha-sec"><h3>${p.setor ? "Reencaminhar" : "Revisão humana"}</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><div class="campo" style="flex:1 1 200px"><label class="rotulo" for="fDest">${p.setor ? "Novo setor" : "Setor definitivo"}</label><select class="ctl" id="fDest">${ORDEM.filter(id=>id!==p.setor).map(id=>`<option value="${id}" ${a.sugestao===id && !p.setor?"selected":""}>${esc(SETORES[id].nome)}${a.sugestao===id?" (sugerido)":""}</option>`).join("")}</select></div>
        <button class="btn" type="button" id="fMover">${p.setor ? "Reencaminhar" : "Definir setor"}</button></div>
        <p class="ajuda" style="margin-top:6px">A operação pede confirmação${p.setor ? "" : " e justificativa"} e fica registrada na auditoria.</p></section>`}
      ${p.setor ? `<section class="folha-sec"><h3>Documentos exigidos por ${esc(SETORES[p.setor].nome)}</h3><div class="docs-l">${docsExigidos(p.setor).map(d=>`<label class="opcao"><input type="checkbox" data-doc="${esc(d)}" ${p.docs.includes(d)?"checked":""} ${p.concluido?"disabled":""}><span>${esc(d)}</span>${p.docs.includes(d) ? `<span class="tag st-fim">Recebido</span>` : `<span class="tag st-pen">Ausente</span>`}</label>`).join("")}</div></section>` : ""}
      <section class="folha-sec"><h3>Requerimento</h3><p class="texto-orig">${esc(p.texto)}</p><p class="t-meta" style="margin-top:6px">Interessado: ${esc(p.interessado)}</p></section>
      <section class="folha-sec"><h3>Histórico interno</h3><ol class="tempo">${p.hist.map((h,i)=>`<li class="${i===p.hist.length-1?"atual":"feito"}"><span class="marco">${i===p.hist.length-1?"":ico("i-check")}</span><div><b>${esc(h.txt)}</b><time>${hora(h.quando)}${h.pub ? "" : " · visível apenas internamente"}</time></div></li>`).join("")}</ol></section>
    </div>
    <div class="folha-pe">${p.concluido ? `<span class="tag st-fim">${ico("i-check")}Processo concluído</span>` : `<button class="btn btn-pri" type="button" id="fConcluir" ${st!=="Encaminhado"?"disabled":""}>Concluir processo</button>`}
      <button class="btn" type="button" data-cons="${esc(p.numero)}">Ver na consulta pública</button>
      ${!p.concluido && st!=="Encaminhado" ? `<p class="nota">${p.setor ? `Para concluir, registre os documentos ausentes: ${esc(fal.join(", "))}.` : "Para concluir, defina primeiro o setor responsável."}</p>` : ""}</div>`;
}
$("folha").addEventListener("click", async e=>{
  const p = processos.find(x=>x.id===abertoId); if (!p) return;
  if (e.target.closest("#fFechar")) return fechar();
  if (e.target.closest("#fMover")){ const ok = await solicitarMovimento([p], $("fDest").value); if (ok) rFolha(p); return; }
  if (e.target.closest("#fConcluir")){
    const r = await confirmar({titulo:"Concluir processo", ok:"Concluir", corpo:`<p>Concluir <span class="mono">${esc(p.numero)}</span>? O processo deixa as filas operacionais e o histórico continua disponível na consulta pública.</p>`});
    if (!r) return; const fs = foto([p]); concluir(p); atualizar(); rFolha(p);
    avisar(`${p.numero} concluído.`, ()=>{ restaurar(fs); registrarAud("DESFEITO", p, {detalhe:"Conclusão desfeita."}); atualizar(); if (abertoId===p.id) rFolha(p); avisar("Conclusão desfeita."); });
  }
});
$("folha").addEventListener("change", e=>{
  const c = e.target.closest("[data-doc]"); if (!c) return;
  const p = processos.find(x=>x.id===abertoId); const d = c.dataset.doc, fs = foto([p]);
  marcarDoc(p, d); atualizar(); rFolha(p); $("folha").querySelector(`[data-doc="${CSS.escape(d)}"]`)?.focus();
  avisar(p.docs.includes(d) ? `${d}: registrado como recebido.` : `${d}: marcado como ausente.`, ()=>{ restaurar(fs); registrarAud("DESFEITO", p, {detalhe:`Registro do documento ${d} desfeito.`}); atualizar(); if (abertoId===p.id) rFolha(p); });
});
$("veu").addEventListener("click", fechar);
