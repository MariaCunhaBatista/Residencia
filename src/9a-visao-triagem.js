/* =====================================================================
   TELA: VISÃO GERAL (resumo, mesa de protocolo, pendências, indicadores)
   ===================================================================== */
let novoId = null;
const abertos = () => processos.filter(p=>!p.concluido);
const porSit = (lista, st) => lista.filter(p=>situacao(p)===st);
const ordenarPrio = (a,b) => ({Alta:0,"Média":1,Normal:2}[a.analise.prio] - {Alta:0,"Média":1,Normal:2}[b.analise.prio]) || a.recebido-b.recebido;

function kpi(nome, valor, desc, periodo, rota, alerta){
  return `<a class="kpi${alerta?" alerta":""}" href="#${rota}" role="listitem"><span class="kpi-n">${esc(nome)}</span><span class="kpi-v"><b>${valor}</b></span><span class="kpi-d">${esc(desc)}</span><span class="kpi-p">${esc(periodo)}</span></a>`;
}
function tabelaProcessos(lista, {vazioT = "Nenhum processo", vazioD = ""} = {}){
  if (!lista.length) return vazio(vazioT, vazioD);
  return `<table class="tab tab-cartoes"><thead><tr><th scope="col">Protocolo</th><th scope="col">Requerimento</th><th scope="col">Setor</th><th scope="col">Prioridade</th><th scope="col">Índice de confiança</th><th scope="col">Situação</th></tr></thead><tbody>
  ${lista.map(p=>`<tr class="clicavel${p.id===novoId?" novo":""}" data-abrir="${p.id}" tabindex="0" aria-label="Abrir ${esc(p.numero)}, ${esc(p.titulo)}">
    <td data-r="Protocolo" class="nw"><span class="mono">${esc(p.numero)}</span><span class="sec">Recebido às ${hora(p.recebido)}</span></td>
    <td class="cel-princ" data-r="Requerimento"><span class="princ">${esc(p.titulo)}</span><span class="sec">${esc(p.interessado)}</span></td>
    <td data-r="Setor" class="nw">${celSetor(p)}</td>
    <td data-r="Prioridade">${tagPrio(p.analise.prio)}</td>
    <td data-r="Índice">${confianca(p.analise)}</td>
    <td data-r="Situação">${tagSituacao(p)}</td></tr>`).join("")}</tbody></table>`;
}
function motivoPendencia(p){
  const st = situacao(p);
  if (st==="Aguardando revisão humana") return p.analise.semTermos ? "Sem termos reconhecidos no texto" : `Índice de ${p.analise.conf}%, abaixo do limite de ${p.analise.limite}%`;
  if (st==="Pendente de documentação") return `Ausente: ${faltando(p).join(", ")}`;
  return `Prioridade alta · ${SETORES[p.setor].nome}`;
}
function listaPendencias(){
  const ab = abertos();
  return [...porSit(ab,"Aguardando revisão humana").sort(ordenarPrio), ...porSit(ab,"Pendente de documentação").sort(ordenarPrio)];
}
function rVisao(){
  const ab = abertos(), n = processos.length;
  const auto = processos.filter(p=>p.decisao==="automatica").length;
  const enc = porSit(ab,"Encaminhado").length, rev = porSit(ab,"Aguardando revisão humana").length, pen = porSit(ab,"Pendente de documentação").length;
  $("kpis").innerHTML = kpi("Processos recebidos", n, "Registrados no protocolo", "Hoje", "recentes")
    + kpi("Classificados automaticamente", auto, `Índice igual ou acima do limite`, "Hoje", "indicadores")
    + kpi("Encaminhados", enc, "Na fila do setor, com documentação completa", "Situação atual", "setores")
    + kpi("Em revisão humana", rev, "Aguardam definição de setor por um servidor", "Situação atual", "pendencias", rev>0)
    + kpi("Pendências documentais", pen, "Aguardam documentos do interessado", "Situação atual", "pendencias", pen>0);
  $("atualizado").textContent = `Atualizado às ${hora(new Date())}`;
  $("mesaResumo").innerHTML = tabelaProcessos(processos.slice(-7).reverse());
  const maxSet = Math.max(1, ...ORDEM.map(id=>ab.filter(p=>p.setor===id).length));
  $("dist").innerHTML = ORDEM.map(id=>{ const q = ab.filter(p=>p.setor===id).length, pq = ab.filter(p=>p.setor===id && situacao(p)==="Pendente de documentação").length;
      return `<li class="c-${SETORES[id].sigla}"><span class="setor">${esc(SETORES[id].nome)}</span><span><b>${q}</b><small>${pq ? `${pq} com pendência` : "sem pendência"}</small></span><span class="barra" aria-hidden="true"><i style="width:${q/maxSet*100}%"></i></span></li>`; }).join("")
    + `<li class="c-rev dist-sep"><span class="setor">Aguardando revisão humana</span><span><b>${rev}</b><small>sem setor definido</small></span></li>`;
  const pend = listaPendencias().slice(0,5);
  $("pendResumo").innerHTML = pend.length ? pend.map(p=>`<li><button type="button" data-abrir="${p.id}"><b style="font-weight:500">${esc(p.titulo)}</b><span class="mot"><span class="mono">${esc(p.numero)}</span> · ${esc(motivoPendencia(p))}</span><span class="pend-tag">${tagSituacao(p, situacao(p)==="Aguardando revisão humana" ? "Revisão" : "Documentação")}</span></button></li>`).join("")
    : `<li>${vazio("Nenhuma pendência", "Todos os processos em aberto têm setor e documentação completa.")}</li>`;
  $("ativ").innerHTML = auditoria.slice(0,5).map(a=>`<li><time>${hora(a.quando)}</time><div><b>${esc(EVENTOS[a.acao])}</b><p>${a.num ? `<span class="mono">${esc(a.num)}</span> · ` : ""}${esc(resumoEvento(a))}</p></div></li>`).join("");
  $("nPend").textContent = rev + pen;
}
function resumoEvento(a){
  if (a.antes && a.depois) return `${a.antes} → ${a.depois}${a.detalhe ? `. ${a.detalhe}` : ""}`;
  if (a.depois) return `${a.depois}${a.detalhe ? `. ${a.detalhe}` : ""}`;
  return a.detalhe || a.resp;
}

/* Mesa de protocolo completa */
let mesaSit = "";
const SIT_FILTROS = [["","Todas"],["Encaminhado","Encaminhados"],["Pendente de documentação","Pendentes"],["Aguardando revisão humana","Revisão humana"],["Concluído","Concluídos"]];
function rMesaCompleta(){
  $("segMesa").innerHTML = SIT_FILTROS.map(([v,t])=>`<button type="button" data-msit="${esc(v)}" aria-pressed="${mesaSit===v}">${t}<span class="n">${v ? porSit(processos,v).length : processos.length}</span></button>`).join("");
  const q = norm($("buscaMesa").value);
  const lista = processos.filter(p=>(!mesaSit || situacao(p)===mesaSit) && (!q || norm(`${p.numero} ${p.titulo} ${p.interessado}`).includes(q))).slice().reverse();
  $("mesaCompleta").innerHTML = tabelaProcessos(lista, {vazioT:"Nenhum processo encontrado", vazioD:"Revise o termo buscado ou a situação selecionada."});
}
$("segMesa").addEventListener("click", e=>{ const b = e.target.closest("[data-msit]"); if (!b) return; mesaSit = b.dataset.msit; rMesaCompleta(); });
$("buscaMesa").addEventListener("input", rMesaCompleta);

/* Pendências */
function rPendencias(){
  const ab = abertos(), rev = porSit(ab,"Aguardando revisão humana").sort(ordenarPrio), pen = porSit(ab,"Pendente de documentação").sort(ordenarPrio);
  const alta = porSit(ab,"Encaminhado").filter(p=>p.analise.prio==="Alta");
  $("pendSub").textContent = rev.length + pen.length ? `${pl(rev.length + pen.length, "processo exige", "processos exigem")} intervenção. Os de prioridade alta aparecem primeiro.` : "Nenhum processo exige intervenção no momento.";
  const grupo = (t, d, lista, vt) => `<section class="pnl"><div class="pnl-cab"><div><h2>${t} <span class="cont">${lista.length}</span></h2><p>${d}</p></div></div><div class="tab-w">${tabelaProcessos(lista,{vazioT:vt})}</div></section>`;
  $("pendGrupos").innerHTML = grupo("Processos aguardando revisão humana", "Índice abaixo do limite ou sem termos reconhecidos. Um servidor deve definir o setor.", rev, "Nenhum processo aguardando revisão.")
    + grupo("Pendências documentais", "Setor definido, mas faltam documentos exigidos.", pen, "Nenhuma pendência documental.")
    + grupo("Prioridade alta em andamento", "Encaminhados com prioridade alta, para acompanhamento.", alta, "Nenhum processo de prioridade alta em andamento.");
}

/* Indicadores */
let indSetor = "", grafFoco = null;
$("indSetor").innerHTML = `<option value="">Todos os setores</option>` + ORDEM.map(id=>`<option value="${id}">${esc(SETORES[id].nome)}</option>`).join("") + `<option value="revisao">Aguardando revisão humana</option>`;
$("indSetor").addEventListener("change", e=>{ indSetor = e.target.value; rIndicadores(); });
const fonteInd = () => indSetor==="revisao" ? processos.filter(p=>!p.setor) : indSetor ? processos.filter(p=>p.setor===indSetor) : processos;
function rIndicadores(){
  const f = fonteInd();
  $("kpisInd").innerHTML = kpi("Recebidos", f.length, "No recorte selecionado", "Hoje", "recentes")
    + kpi("Encaminhados", porSit(f,"Encaminhado").length, "Documentação completa", "Situação atual", "setores")
    + kpi("Pendentes de documentação", porSit(f,"Pendente de documentação").length, "Aguardam o interessado", "Situação atual", "pendencias")
    + kpi("Em revisão humana", porSit(f,"Aguardando revisão humana").length, "Sem setor definido", "Situação atual", "pendencias")
    + kpi("Concluídos", porSit(f,"Concluído").length, "Finalizados pelo setor", "Hoje", "recentes");
  const comTermos = f.filter(p=>!p.analise.semTermos), media = comTermos.length ? Math.round(comTermos.reduce((s,p)=>s+p.analise.conf,0)/comTermos.length) : 0;
  const auto = f.filter(p=>p.decisao==="automatica").length, hum = f.filter(p=>p.decisao==="humana").length, pend = f.filter(p=>p.decisao==="pendente").length, sem = f.filter(p=>p.analise.semTermos).length;
  const tot = Math.max(1, f.length);
  const linha = (cls, t, v, d) => `<li class="${cls}"><span class="setor">${t}</span><span><b>${v}</b><small>${d}</small></span><span class="barra" aria-hidden="true"><i style="width:${v/tot*100}%"></i></span></li>`;
  $("distConf").innerHTML = linha("c-com","Automática",auto,`${Math.round(auto/tot*100)}% do recorte`) + linha("c-adm","Revisão concluída",hum,"setor definido por servidor") + linha("c-rev","Aguardando revisão",pend,`${sem} sem termos`)
    + `<li class="dist-sep"><span>Índice médio de confiança</span><span><b>${comTermos.length ? media+"%" : "—"}</b><small>limite ${Math.round(cfg.min*100)}%</small></span></li>`;
  desenharGrafico();
}
function desenharGrafico(){
  const s = $("graf"); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const f = fonteInd(), horas = [], agora = new Date();
  for (let i=5;i>=0;i--){ const d = new Date(agora); d.setMinutes(0,0,0); d.setHours(d.getHours()-i); horas.push(d); }
  const cont = horas.map(h=>f.filter(p=>p.recebido>=h && p.recebido<new Date(h.getTime()+3600000)).length);
  const max = Math.max(2,...cont), l = 28, r = 12, t = 16, b = 26, base = H-b;
  const x = i => l + i*(W-l-r)/5, y = v => t + (H-t-b)*(1-v/max);
  const iSel = grafFoco ?? cont.length-1;
  const grade = [0, Math.round(max/2), max].map(v=>`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--borda)" stroke-width="1"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--texto-2)">${v}</text>`).join("");
  const bw = Math.min(40, (W-l-r)/6*0.5);
  s.setAttribute("aria-label", "Processos recebidos por hora: " + horas.map((h,i)=>`${h.getHours()}h, ${cont[i]}`).join("; "));
  s.innerHTML = grade + cont.map((v,i)=>`<rect x="${x(i)-bw/2}" y="${y(v)}" width="${bw}" height="${Math.max(0,base-y(v))}" rx="2" fill="${i===iSel?"var(--azul-500)":"var(--azul-100)"}"/>`).join("")
    + horas.map((h,i)=>`<text x="${x(i)}" y="${H-6}" text-anchor="middle" font-size="12" fill="var(--texto-2)">${String(h.getHours()).padStart(2,"0")}h</text>`).join("")
    + `<text x="${Math.min(Math.max(x(iSel),60),W-60)}" y="${y(cont[iSel])-8}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--texto)">${pl(cont[iSel],"processo","processos")}</text>`;
  s._xs = horas.map((_,i)=>x(i));
}
new ResizeObserver(()=>desenharGrafico()).observe($("graf"));
$("graf").parentElement.addEventListener("pointermove", e=>{ const s = $("graf"), xs = s._xs; if (!xs) return; const px = e.clientX - s.getBoundingClientRect().left; let k = 0; xs.forEach((v,i)=>{ if (Math.abs(v-px) < Math.abs(xs[k]-px)) k = i; }); if (k!==grafFoco){ grafFoco = k; desenharGrafico(); } });
$("graf").parentElement.addEventListener("pointerleave", ()=>{ grafFoco = null; desenharGrafico(); });

/* =====================================================================
   TELA: TRIAGEM (registro em quatro etapas, resultado e revisão humana)
   ===================================================================== */
let etapa = 1, maxEtapa = 1, triando = false;
const docsMarcados = new Set();
$("exemplo").innerHTML += EXEMPLOS.map((e,i)=>`<option value="${i}">${esc(e.r)}</option>`).join("");
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
function limparTriagem(){
  $("formTri").reset(); $("exemplo").value = ""; docsMarcados.clear(); $("fData").value = hojeISO(); $("fProt").value = numeroDe(seq);
  ["fTitulo","fTexto"].forEach(id=>erroCampo(id,"")); maxEtapa = 1; irEtapa(1, true); rPrevia();
}
$("exemplo").addEventListener("change", e=>{
  const ex = EXEMPLOS[Number(e.target.value)]; if (!ex) return;
  $("fTitulo").value = ex.t; $("fInteressado").value = ex.i; $("fOrigem").value = ORIGENS[ex.o]; $("fTexto").value = ex.x;
  docsMarcados.clear(); ex.d.forEach(d=>docsMarcados.add(d));
  ["fTitulo","fTexto"].forEach(id=>erroCampo(id,"")); maxEtapa = 4; irEtapa(etapa, true); rPrevia();
  avisar(`Exemplo “${ex.r}” carregado nas quatro etapas. Confira antes de registrar.`);
});
const analiseAtual = () => analisar($("fTitulo").value, $("fTexto").value);
function rPrevia(){
  $("fTextoCont").textContent = pl($("fTexto").value.trim().length, "caractere", "caracteres");
  const a = analiseAtual(), vazioForm = !$("fTitulo").value.trim() && !$("fTexto").value.trim();
  $("previa").innerHTML = vazioForm ? `<p class="t-2">Preencha o tipo e o texto do requerimento para ver a análise preliminar.</p>` : `<dl class="defs">
    <div><dt>Setor sugerido</dt><dd>${a.sugestao ? tagSetor(a.sugestao) : `<span class="t-2">Nenhum</span>`}</dd></div>
    <div><dt>Índice</dt><dd style="width:100%">${confianca(a, true)}</dd></div>
    <div><dt>Prioridade</dt><dd>${tagPrio(a.prio)}</dd></div>
    <div><dt>Termos</dt><dd>${a.termos.length ? `<span class="termos">${a.termos.map(t=>`<span class="termo">${esc(t)}</span>`).join("")}</span>` : `<span class="t-2">Nenhum reconhecido</span>`}</dd></div>
    <div><dt>Decisão prevista</dt><dd>${a.revisao ? `<span class="tag st-rev">${ico("i-pessoa")}Revisão humana</span>` : `<span class="tag st-enc">${ico("i-seta")}Encaminhamento automático</span>`}</dd></div></dl>`;
  rDocsEtapa(a);
}
function rDocsEtapa(a = analiseAtual()){
  const exig = docsExigidos(a.sugestao), outros = TODOS_DOCS.filter(d=>!exig.includes(d));
  const item = (d, obrig) => `<label class="opcao"><input type="checkbox" value="${esc(d)}" ${docsMarcados.has(d)?"checked":""}><span>${esc(d)}</span>${obrig ? `<span class="tag ${docsMarcados.has(d)?"st-fim":"st-pen"}">${docsMarcados.has(d)?"Anexado":"Obrigatório"}</span>` : `<span class="t-meta">Complementar</span>`}</label>`;
  $("docsG").innerHTML = a.sugestao
    ? `<div><h3>Exigidos para ${esc(SETORES[a.sugestao].nome)} (setor sugerido)</h3><div class="docs-l">${exig.map(d=>item(d,true)).join("")}</div></div>
       <div><h3>Outros documentos</h3><div class="docs-l">${outros.map(d=>item(d,false)).join("")}</div></div>
       ${a.revisao ? `<div class="aviso aviso-atencao">${ico("i-info")}<span>O setor ainda depende de revisão humana. A exigência documental será confirmada quando o setor for definido.</span></div>` : ""}`
    : `<div class="aviso aviso-neutro">${ico("i-info")}<span>Nenhum setor sugerido ainda. Marque os documentos recebidos; a exigência é definida junto com o setor.</span></div><div class="docs-l">${TODOS_DOCS.map(d=>item(d,false)).join("")}</div>`;
}
$("docsG").addEventListener("change", e=>{ const c = e.target.closest("input[type=checkbox]"); if (!c) return; c.checked ? docsMarcados.add(c.value) : docsMarcados.delete(c.value); rDocsEtapa(); });
$("criterios").innerHTML = [
  "O tipo e o texto do requerimento são comparados com as palavras-chave de cada setor.",
  "O índice de confiança é a parcela dos termos reconhecidos que aponta para o setor sugerido. Não é uma probabilidade estatística de acerto.",
  `Com índice igual ou acima do limite, o processo segue o fluxo automático. Abaixo dele, vai para revisão humana.`,
  "A prioridade sobe com termos de urgência e com valores iguais ou acima do parâmetro definido em Regras.",
  "Os documentos exigidos dependem do setor. Na falta de algum, o processo fica pendente de documentação."
].map((t,i)=>`<li><span class="cont">${i+1}</span><span>${t}</span></li>`).join("");
["fTitulo","fTexto"].forEach(id=>$(id).addEventListener("input", ()=>{ if ($(id).getAttribute("aria-invalid")==="true") validaEtapa(id==="fTitulo"?1:2); rPrevia(); }));

function irEtapa(n, semFoco){
  etapa = n; maxEtapa = Math.max(maxEtapa, n);
  $$("#formTri .etapa").forEach(s=>s.hidden = Number(s.dataset.etp)!==n);
  $$("#passosW li").forEach((li,i)=>{ const k = i+1, b = li.querySelector("button");
    li.className = k===n ? "atual" : k<=maxEtapa && k<n ? "feito" : "";
    b.disabled = k>maxEtapa; b.querySelector(".num").innerHTML = k<n ? ico("i-check") : k;
    k===n ? b.setAttribute("aria-current","step") : b.removeAttribute("aria-current"); });
  $("btnVoltar").hidden = n===1;
  $("btnAvancar").textContent = n===4 ? "Registrar e classificar" : "Continuar";
  if (n===3) rDocsEtapa();
  if (n===4) rRevisar();
  const foco = {1:"fTitulo",2:"fTexto"}[n]; if (foco && !semFoco) setTimeout(()=>$(foco).focus({preventScroll:true}), 30);
}
function validaEtapa(n){
  if (n===1) return erroCampo("fTitulo", $("fTitulo").value.trim() ? "" : "Informe o tipo de requerimento.");
  if (n===2) return erroCampo("fTexto", $("fTexto").value.trim().length >= 10 ? "" : "Informe o texto do requerimento (mínimo de 10 caracteres). A classificação depende dele.");
  return true;
}
function rRevisar(){
  const a = analiseAtual(), docs = [...docsMarcados];
  const l = (rot, val, k) => `<div><dt>${rot}</dt><dd>${val}${k ? ` <button class="link" type="button" data-editar="${k}">Editar</button>` : ""}</dd></div>`;
  const dt = $("fData").value ? new Date($("fData").value+"T12:00").toLocaleDateString("pt-BR") : "—";
  $("revisar").innerHTML = l("Protocolo", `<span class="mono">${esc($("fProt").value)}</span>`) + l("Recebido em", dt, 1) + l("Tipo de requerimento", esc($("fTitulo").value.trim()), 1)
    + l("Interessado", esc($("fInteressado").value.trim() || "Não informado"), 1) + l("Origem", esc($("fOrigem").value), 1)
    + l("Requerimento", `<span style="flex:1;min-width:200px">${esc($("fTexto").value.trim())}</span>`, 2)
    + l("Documentos", docs.length ? esc(docs.join(", ")) : `<span class="t-2">Nenhum anexado</span>`, 3)
    + l("Classificação prevista", a.revisao ? `<span class="tag st-rev">${ico("i-pessoa")}Revisão humana</span><span class="t-meta">${esc(motivoRevisao(a))}</span>` : `${tagSetor(a.sugestao)}<span class="t-meta">índice ${a.conf}%</span>`);
}
$("revisar").addEventListener("click", e=>{ const b = e.target.closest("[data-editar]"); if (b) irEtapa(Number(b.dataset.editar)); });
$("passosW").addEventListener("click", e=>{ const b = e.target.closest("[data-etp]"); if (!b || b.disabled) return; const n = Number(b.dataset.etp); if (n>etapa) for (let k=etapa;k<n;k++) if (!validaEtapa(k)) return irEtapa(k); irEtapa(n); });
$("btnVoltar").addEventListener("click", ()=>{ if (etapa>1) irEtapa(etapa-1); });
$("formTri").addEventListener("submit", async ev=>{
  ev.preventDefault(); if (triando) return;
  if (!validaEtapa(etapa)) return;
  if (etapa<4){ irEtapa(etapa+1); return; }
  triando = true; $("btnAvancar").disabled = true;
  const [yy,mm,dd] = ($("fData").value || hojeISO()).split("-").map(Number), agora = new Date(), quando = new Date(yy, mm-1, dd, agora.getHours(), agora.getMinutes(), agora.getSeconds());
  const p = registrar({t:$("fTitulo").value.trim(), i:$("fInteressado").value.trim(), origem:$("fOrigem").value, o:ORIGENS.indexOf($("fOrigem").value), x:$("fTexto").value.trim(), d:[...docsMarcados]}, quando);
  $("triForm").hidden = true; $("triRes").hidden = false; window.scrollTo(0,0);
  $("triSub").innerHTML = `Protocolo <span class="mono">${esc(p.numero)}</span> registrado. ${esc(p.titulo)}.`;
  const passos = ["Processo recebido","Análise do texto do requerimento","Identificação do setor","Determinação da prioridade","Verificação documental","Decisão de encaminhamento"];
  $("resTri").innerHTML = `<section class="pnl"><div class="pnl-cab"><h2>Classificação em andamento</h2></div><div class="pnl-corpo"><ol class="etapas-analise" id="progTri">${passos.map(t=>`<li><span class="ind"></span>${t}</li>`).join("")}</ol></div></section>`;
  const lis = $$("#progTri li");
  for (const li of lis){ li.classList.add("rodando"); await new Promise(r=>setTimeout(r, reduz() ? 0 : 160)); li.classList.remove("rodando"); li.classList.add("ok"); li.querySelector(".ind").innerHTML = ico("i-check"); }
  rResultado(p); atualizar();
  avisar(p.setor ? `Classificação automática concluída: ${SETORES[p.setor].nome}.` : "Classificação encaminhada para revisão humana.");
  triando = false; $("btnAvancar").disabled = false;
});
$("btnOutro").addEventListener("click", ()=>{ limparTriagem(); $("triRes").hidden = true; $("triForm").hidden = false; window.scrollTo(0,0); setTimeout(()=>$("fTitulo").focus(), 30); });

function marcarTermos(txt, termos){
  let h = esc(txt);
  const var_ = {a:"[aáàâã]",e:"[eéê]",i:"[ií]",o:"[oóôõ]",u:"[uú]",c:"[cç]"};
  termos.forEach(t=>{ const pad = norm(t).replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/[aeiouc]/g, ch=>var_[ch]); h = h.replace(new RegExp(`(^|[^\\p{L}\\d])(${pad})(?=[^\\p{L}\\d]|$)`,"giu"), "$1<mark>$2</mark>"); });
  return h;
}
function rResultado(p){
  const a = p.analise, fal = faltando(p), st = situacao(p);
  const pendRev = p.decisao==="pendente";
  const cab = pendRev
    ? `<div class="decisao rev"><span class="ic-d">${ico("i-pessoa")}</span><div><h2>Classificação encaminhada para revisão humana</h2><p>${esc(motivoRevisao(a))} Nenhuma classificação definitiva foi feita pelo sistema.</p></div></div>`
    : p.decisao==="humana"
      ? `<div class="decisao auto"><span class="ic-d">${ico("i-pessoa-ok")}</span><div><h2>Revisão humana concluída</h2><p>Setor definido por ${esc(p.revisor)}. A classificação inicial foi preservada no histórico.</p></div></div>`
      : `<div class="decisao auto"><span class="ic-d">${ico("i-check")}</span><div><h2>Classificação automática concluída</h2><p>Índice igual ou acima do limite de ${a.limite}%. ${st==="Encaminhado" ? "Encaminhamento realizado." : "Encaminhamento aguarda a documentação."}</p></div></div>`;
  const fatos = `<dl class="fatos-g">
    <div class="fato"><dt>${pendRev ? "Setor sugerido" : "Setor responsável"}</dt><dd>${pendRev ? (a.sugestao ? `<span class="setor c-${SETORES[a.sugestao].sigla}">${esc(SETORES[a.sugestao].nome)}</span><span class="t-meta" style="display:block;width:100%">Sugestão, não definitiva</span>` : `<span class="t-2">Sem sugestão</span>`) : tagSetor(p.setor)}</dd></div>
    <div class="fato"><dt>Índice de confiança</dt><dd>${confianca(a, true, p.decisao==="humana")}</dd></div>
    <div class="fato"><dt>Prioridade</dt><dd>${tagPrio(a.prio)}</dd></div>
    <div class="fato"><dt>Documentação</dt><dd>${p.setor ? (fal.length ? `<span class="tag st-pen">${ico("i-doc-alerta")}${pl(fal.length,"pendência","pendências")}</span>` : `<span class="tag st-fim">${ico("i-check")}Completa</span>`) : `<span class="t-2">Definida após a revisão</span>`}</dd></div></dl>`;
  const just = `<div class="pnl-corpo"><dl class="defs">
    <div><dt>Justificativa</dt><dd>${esc(justificativa(a))}</dd></div>
    <div><dt>Termos identificados</dt><dd>${a.termos.length ? `<span class="termos">${a.termos.map(t=>`<span class="termo">${esc(t)}</span>`).join("")}</span>` : `<span class="t-2">Nenhum</span>`}</dd></div>
    <div><dt>Critérios de prioridade</dt><dd>${a.motivos.length ? a.motivos.map(m=>`${esc(m.txt)} (+${m.peso})`).join("; ") : "Nenhum termo de urgência ou valor acima do parâmetro."}</dd></div>
    <div><dt>Documentos pendentes</dt><dd>${p.setor ? (fal.length ? esc(fal.join(", ")) : "Nenhum") : "Definidos após a revisão humana"}</dd></div>
    <div><dt>Situação</dt><dd>${tagSituacao(p)}</dd></div>
    ${p.decisao==="humana" ? `<div><dt>Justificativa do servidor</dt><dd>${esc(p.justRevisao)}</dd></div>` : ""}</dl></div>`;
  const revForm = pendRev ? `<section class="pnl" aria-labelledby="hRevH"><div class="pnl-cab"><div><h2 id="hRevH">Revisão humana</h2><p>Analise o requerimento, escolha o setor definitivo e registre a justificativa.</p></div></div>
    <div class="pnl-corpo revisao-h">
      <div class="campo"><span class="rotulo">Texto original</span><div class="texto-orig">${marcarTermos(p.texto, Object.values(a.porSetor).flat())}</div><span class="ajuda">Termos reconhecidos destacados.</span>
        <dl class="defs" style="margin-top:12px"><div><dt>Setor sugerido</dt><dd>${a.sugestao ? tagSetor(a.sugestao) : "Sem sugestão"}</dd></div><div><dt>Motivo da revisão</dt><dd>${esc(motivoRevisao(a))}</dd></div>
          <div><dt>Termos por setor</dt><dd>${ORDEM.filter(id=>a.porSetor[id].length).map(id=>`${esc(SETORES[id].nome)}: ${a.porSetor[id].map(esc).join(", ")}`).join("<br>") || "Nenhum"}</dd></div></dl></div>
      <form class="campo" id="formRev" style="align-content:start;gap:16px" novalidate>
        <fieldset style="border:0;margin:0;padding:0;display:grid;gap:6px"><legend class="rotulo" style="margin-bottom:6px">Setor definitivo</legend>
          <div class="setores-esc">${ORDEM.map(id=>`<label class="opcao"><input type="radio" name="revSetor" value="${id}" ${a.sugestao===id?"checked":""}><span class="setor c-${SETORES[id].sigla}">${esc(SETORES[id].nome)}</span>${a.sugestao===id ? `<span class="t-meta" style="margin-left:auto">Sugerido</span>` : ""}</label>`).join("")}</div></fieldset>
        <div class="campo"><label class="rotulo" for="revJust">Justificativa</label><textarea class="ctl" id="revJust" aria-describedby="revJustErr" placeholder="Ex.: o pedido trata de cobrança de ICMS; o contrato citado é apenas contexto."></textarea><p class="erro-campo" id="revJustErr" hidden></p></div>
        <div><button class="btn btn-pri" type="submit">Confirmar encaminhamento</button></div>
      </form></div></section>` : "";
  $("resTri").innerHTML = `<section class="pnl">${cab}${fatos}</section>${revForm}
    <section class="pnl"><div class="pnl-cab"><h2>Fundamentação da decisão</h2></div>${just}
      <details class="tec"><summary>Detalhes técnicos da integração com o API Center</summary><div class="tec-g">
        <div><p class="t-meta" style="margin-bottom:6px">Requisição · POST /api/processos (simulada)</p><pre>${esc(JSON.stringify({tipo:p.titulo, interessado:p.interessado, origem:p.origem, documentos:p.docs}, null, 2))}</pre></div>
        <div><p class="t-meta" style="margin-bottom:6px">Resposta · 201 (simulada)</p><pre>${esc(JSON.stringify({protocolo:p.numero, situacao:st, setor:p.setor ? SETORES[p.setor].nome : null, setorSugerido:a.sugestao ? SETORES[a.sugestao].nome : null, indiceConfianca:a.conf, limite:a.limite, prioridade:a.prio, documentosPendentes:fal}, null, 2))}</pre></div></div></details>
      <div class="pnl-pe"><button class="btn" type="button" data-abrir="${p.id}">Abrir processo</button><a class="btn" href="#setores">Ir para Setores</a></div></section>`;
  const fr = $("formRev");
  if (fr) fr.addEventListener("submit", async ev=>{
    ev.preventDefault();
    const setor = fr.querySelector("[name=revSetor]:checked")?.value, just = $("revJust").value.trim();
    if (!setor){ avisar("Selecione o setor definitivo.", null, "erro"); return; }
    if (!erroCampo("revJust", just.length >= 10 ? "" : "Registre a justificativa da decisão (mínimo de 10 caracteres).")) { $("revJust").focus(); return; }
    const ok = await confirmar({titulo:"Confirmar encaminhamento", ok:"Confirmar encaminhamento", corpo:`<p>O processo <span class="mono">${esc(p.numero)}</span> será encaminhado para <b>${esc(SETORES[setor].nome)}</b>. A decisão e a justificativa serão registradas na auditoria em nome de ${esc(responsavel())}.</p>`});
    if (!ok) return;
    revisar(p, setor, just); atualizar(); rResultado(p);
    avisar(`Encaminhamento realizado para ${SETORES[setor].nome}.`);
  });
}
