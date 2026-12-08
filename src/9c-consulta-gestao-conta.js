/* =====================================================================
   CONSULTA PÚBLICA (contribuinte)
   Mostra só informações destinadas ao contribuinte: sem índice, termos,
   justificativas internas ou registros de auditoria.
   ===================================================================== */
let uplAlvo = null, consP = null;
const ORIENT = {
  "Aguardando revisão humana":"Seu requerimento está em análise para definição do setor responsável. Nenhuma ação é necessária neste momento.",
  "Pendente de documentação":"Envie os documentos indicados abaixo para que o processo siga ao setor responsável.",
  "Encaminhado":"O processo está com o setor responsável. As próximas movimentações aparecerão nesta página.",
  "Concluído":"O processo foi concluído. O histórico permanece disponível para consulta."
};
function rConsExemplos(){ $("consExemplos").innerHTML = `Protocolos fictícios para teste: ${processos.slice(-3).reverse().map(p=>`<button class="link mono" type="button" data-cons="${esc(p.numero)}">${esc(p.numero)}</button>`).join(", ")}`; }
async function consultar(v){
  const alvo = norm(v).trim();
  if (!erroCampo("cNum", alvo ? "" : "Informe o número do protocolo.")) { $("resCons").innerHTML = ""; return; }
  $("btnCons").disabled = true; $("btnCons").innerHTML = `<span class="carrega" aria-hidden="true"></span>Consultando`;
  $("resCons").innerHTML = `<div class="pub-res" aria-busy="true"><section class="pnl"><div class="pnl-corpo" style="display:grid;gap:12px"><span class="esq" style="width:40%"></span><span class="esq" style="width:70%;height:18px"></span><span class="esq" style="width:90%"></span><span class="esq" style="width:60%"></span></div></section><section class="pnl"><div class="pnl-corpo" style="display:grid;gap:12px"><span class="esq"></span><span class="esq"></span><span class="esq" style="width:50%"></span></div></section></div>`;
  await new Promise(r=>setTimeout(r, reduz() ? 0 : 350));
  $("btnCons").disabled = false; $("btnCons").textContent = "Consultar";
  const p = processos.find(x=>norm(x.numero)===alvo || (/^\d+$/.test(alvo) && x.id===Number(alvo)));
  if (!p){ consP = null; $("resCons").innerHTML = `<div class="aviso aviso-erro" role="alert">${ico("i-alerta")}<span><b>Protocolo não encontrado</b>Confira o número informado. O formato é SEFAZ-${ANO}-00001.</span></div>`; return; }
  consP = p; rConsulta(p);
}
function rConsulta(p){
  const st = situacao(p), fal = faltando(p), pubs = p.hist.filter(h=>h.pub), ult = pubs.at(-1);
  $("resCons").innerHTML = `<div class="pub-res">
    <div style="display:grid;gap:20px">
      <section class="pnl"><div class="pnl-cab"><div><p class="mono t-meta">${esc(p.numero)}</p><h2>${esc(p.titulo)}</h2></div></div>
        <div class="pnl-corpo" style="display:grid;gap:16px">
          <div class="pub-situ">${tagSituacao(p)}</div>
          <p>${esc(ORIENT[st])}</p>
          <dl class="defs">
            <div><dt>Data de abertura</dt><dd>${dataHora(p.recebido)}</dd></div>
            <div><dt>Setor responsável</dt><dd>${p.setor ? esc(SETORES[p.setor].nome) : "Em definição"}</dd></div>
            <div><dt>Última atualização</dt><dd>${dataHora(ult.quando)}</dd></div></dl></div></section>
      ${st==="Pendente de documentação" ? `<section class="pnl" aria-labelledby="hPendPub"><div class="pnl-cab"><div><h2 id="hPendPub">Pendências documentais</h2><p>${pl(fal.length,"documento ausente","documentos ausentes")}</p></div></div>
        <div class="pnl-corpo pub-orient">${fal.map(d=>`<div class="envio"><span>${esc(d)}</span><button class="btn btn-sm" type="button" data-up="${p.id}" data-updoc="${esc(d)}">${ico("i-upload")}Enviar arquivo</button></div>`).join("")}
          <p class="t-meta">Envio simulado nesta demonstração: o arquivo escolhido não sai do seu navegador.</p></div></section>` : ""}
    </div>
    <section class="pnl" aria-labelledby="hHistPub"><div class="pnl-cab"><h2 id="hHistPub">Histórico de movimentações</h2></div><div class="pnl-corpo">
      <ol class="tempo">${pubs.map((h,i)=>`<li class="${i===pubs.length-1?"atual":"feito"}"><span class="marco">${i===pubs.length-1?"":ico("i-check")}</span><div><b>${esc(h.txt)}</b><time>${dataHora(h.quando)}</time></div></li>`).join("")}</ol></div></section></div>`;
}
$("formCons").addEventListener("submit", e=>{ e.preventDefault(); consultar($("cNum").value); });
$("upl").addEventListener("change", ()=>{
  const f = $("upl").files[0]; if (!f || !uplAlvo) return;
  const p = processos.find(x=>x.id===uplAlvo.id); $("upl").value = "";
  if (p && !p.docs.includes(uplAlvo.doc)){ marcarDoc(p, uplAlvo.doc, true); atualizar(); rConsulta(p); avisar(`${uplAlvo.doc} recebido. Envio simulado: o arquivo não saiu do navegador.`); }
  uplAlvo = null;
});

/* =====================================================================
   GESTÃO: AUDITORIA
   ===================================================================== */
const fa = {periodo:"", prot:"", resp:"", acao:"", setor:"", sit:""};
function rFiltrosAud(){
  const resps = [...new Set(auditoria.map(a=>a.resp))].sort();
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${cur===v?"selected":""}>${esc(t)}</option>`;
  $("filtrosAud").innerHTML = `
    <div class="campo"><label class="rotulo" for="faPer">Período</label><select class="ctl" id="faPer" data-fa="periodo">${opt("","Todo o dia",fa.periodo)}${opt("60","Última hora",fa.periodo)}${opt("180","Últimas 3 horas",fa.periodo)}</select></div>
    <div class="campo"><label class="rotulo" for="faProt">Protocolo</label><input class="ctl mono" id="faProt" data-fa="prot" value="${esc(fa.prot)}" placeholder="SEFAZ-…"></div>
    <div class="campo"><label class="rotulo" for="faResp">Responsável</label><select class="ctl" id="faResp" data-fa="resp">${opt("","Todos",fa.resp)}${resps.map(r=>opt(r,r,fa.resp)).join("")}</select></div>
    <div class="campo"><label class="rotulo" for="faAcao">Tipo de ação</label><select class="ctl" id="faAcao" data-fa="acao">${opt("","Todas",fa.acao)}${Object.entries(EVENTOS).map(([k,v])=>opt(k,v,fa.acao)).join("")}</select></div>
    <div class="campo"><label class="rotulo" for="faSetor">Setor</label><select class="ctl" id="faSetor" data-fa="setor">${opt("","Todos",fa.setor)}${ORDEM.map(id=>opt(id,SETORES[id].nome,fa.setor)).join("")}${opt("-","Sem setor definido",fa.setor)}</select></div>
    <div class="campo"><label class="rotulo" for="faSit">Situação resultante</label><select class="ctl" id="faSit" data-fa="sit">${opt("","Todas",fa.sit)}${Object.keys(SITUACOES).map(s=>opt(s,s,fa.sit)).join("")}</select></div>`;
}
function rAud(){
  if (!$("filtrosAud").contains(document.activeElement)) rFiltrosAud();
  const lim = fa.periodo ? Date.now() - Number(fa.periodo)*60000 : 0, q = norm(fa.prot);
  const lista = auditoria.filter(a=>(!lim || a.quando.getTime()>=lim) && (!q || norm(a.num||"").includes(q)) && (!fa.resp || a.resp===fa.resp) && (!fa.acao || a.acao===fa.acao)
    && (!fa.setor || (fa.setor==="-" ? !a.setor : a.setor===fa.setor)) && (!fa.sit || a.situacao===fa.sit));
  const ativos = Object.values(fa).some(Boolean);
  $("audCont").textContent = `${pl(lista.length,"registro","registros")}${ativos ? ` de ${auditoria.length}, com filtros aplicados` : " nesta sessão"}`;
  $("audLimpar").hidden = !ativos;
  $("audTab").innerHTML = lista.length ? `<table class="tab tab-cartoes"><thead><tr><th scope="col">Data e hora</th><th scope="col">Evento</th><th scope="col">Protocolo</th><th scope="col">Responsável</th><th scope="col">Origem</th><th scope="col">Alteração / resultado</th><th scope="col">Justificativa</th></tr></thead><tbody>
    ${lista.map(a=>`<tr><td data-r="Data e hora" style="white-space:nowrap">${dataHora(a.quando)}<span class="sec">#${String(a.id).padStart(4,"0")}</span></td>
      <td class="cel-princ" data-r="Evento"><span class="ev-tipo ev-${a.acao}"><i aria-hidden="true"></i>${esc(EVENTOS[a.acao])}</span></td>
      <td data-r="Protocolo" class="nw">${a.pid ? `<button class="link mono" type="button" data-abrir="${a.pid}">${esc(a.num)}</button>` : `<span class="t-2">—</span>`}</td>
      <td data-r="Responsável">${esc(a.resp)}</td><td data-r="Origem"><span class="origem">${esc(a.origem)}</span></td>
      <td data-r="Alteração">${a.antes || a.depois ? `<span class="mudanca">${a.antes ? `<s>${esc(a.antes)}</s>${ico("i-seta")}` : ""}<b style="font-weight:500">${esc(a.depois||"")}</b></span>` : ""}${a.detalhe ? `<span class="sec">${esc(a.detalhe)}</span>` : ""}</td>
      <td data-r="Justificativa">${a.just ? esc(a.just) : `<span class="t-2">—</span>`}</td></tr>`).join("")}</tbody></table>`
    : vazio("Nenhum registro encontrado", "Ajuste ou limpe os filtros para ver outros registros.");
}
$("filtrosAud").addEventListener("input", e=>{ const c = e.target.closest("[data-fa]"); if (!c) return; fa[c.dataset.fa] = c.value; rAud(); });
$("audLimpar").addEventListener("click", ()=>{ Object.keys(fa).forEach(k=>fa[k]=""); rFiltrosAud(); rAud(); });

/* =====================================================================
   GESTÃO: REGRAS DE TRIAGEM
   ===================================================================== */
let regEdit = null;
const pendente = {min:null, valor:null};
function rParams(){
  const min = pendente.min ?? Math.round(cfg.min*100), val = pendente.valor ?? cfg.valor;
  const nRev = processos.filter(p=>!p.analise.semTermos && p.analise.conf < min).length + processos.filter(p=>p.analise.semTermos).length;
  const nVal = processos.filter(p=>p.analise.valor && p.analise.valor >= val).length;
  $("params").innerHTML = `
    <section class="pnl" aria-labelledby="hLim"><div class="pnl-cab"><div><h2 id="hLim">Limite de confiança</h2><p>Índice mínimo para o encaminhamento automático.</p></div><span class="tag st-neu">Vigente: ${Math.round(cfg.min*100)}%</span></div>
      <div class="pnl-corpo param"><div class="param-v"><label class="rotulo" for="rLim">Novo limite</label><output id="oLim" for="rLim">${min}%</output></div>
        <input type="range" id="rLim" min="30" max="95" step="5" value="${min}" aria-describedby="pLim">
        <p class="ajuda">Abaixo do limite, o processo vai para revisão humana e nenhum setor é definido automaticamente.</p>
        <div class="aviso aviso-neutro" id="pLim">${ico("i-info")}<span>Prévia: com ${min}%, ${nRev} dos ${processos.length} processos de hoje ${nRev===1?"iria":"iriam"} para revisão humana. Processos já classificados não são reavaliados.</span></div></div>
      <div class="pnl-pe"><button class="btn" type="button" data-desc="min" ${pendente.min===null?"disabled":""}>Descartar</button><button class="btn btn-pri" type="button" data-apl="min" ${pendente.min===null?"disabled":""}>Aplicar alteração</button></div></section>
    <section class="pnl" aria-labelledby="hVal"><div class="pnl-cab"><div><h2 id="hVal">Valor para prioridade</h2><p>Valores iguais ou acima somam ${PESO_VALOR} pontos de prioridade.</p></div><span class="tag st-neu">Vigente: ${brl(cfg.valor)}</span></div>
      <div class="pnl-corpo param"><div class="param-v"><label class="rotulo" for="rVal">Novo valor</label><output id="oVal" for="rVal">${brl(val)}</output></div>
        <input type="range" id="rVal" min="10000" max="500000" step="10000" value="${val}" aria-describedby="pVal">
        <p class="ajuda">O valor é identificado no texto pelo padrão “R$”.</p>
        <div class="aviso aviso-neutro" id="pVal">${ico("i-info")}<span>Prévia: com ${brl(val)}, ${pl(nVal,"processo","processos")} de hoje ${nVal===1?"atinge":"atingem"} o critério de valor.</span></div></div>
      <div class="pnl-pe"><button class="btn" type="button" data-desc="valor" ${pendente.valor===null?"disabled":""}>Descartar</button><button class="btn btn-pri" type="button" data-apl="valor" ${pendente.valor===null?"disabled":""}>Aplicar alteração</button></div></section>`;
}
$("params").addEventListener("input", e=>{
  if (e.target.id==="rLim"){ const v = Number(e.target.value); pendente.min = v===Math.round(cfg.min*100) ? null : v; }
  if (e.target.id==="rVal"){ const v = Number(e.target.value); pendente.valor = v===cfg.valor ? null : v; }
  const id = e.target.id; rParams(); $(id)?.focus();
});
$("params").addEventListener("click", async e=>{
  const d = e.target.closest("[data-desc]"); if (d){ pendente[d.dataset.desc] = null; rParams(); return; }
  const b = e.target.closest("[data-apl]"); if (!b) return;
  const k = b.dataset.apl;
  const antes = k==="min" ? `${Math.round(cfg.min*100)}%` : brl(cfg.valor), depois = k==="min" ? `${pendente.min}%` : brl(pendente.valor);
  const nome = k==="min" ? "Limite de confiança" : "Valor para prioridade";
  const r = await confirmar({titulo:`Alterar ${nome.toLowerCase()}`, ok:"Aplicar alteração", corpo:`<p><b>${nome}</b>: <s>${esc(antes)}</s> → <b>${esc(depois)}</b></p><p>Vale para as próximas classificações desta sessão. Processos já classificados não são reavaliados. A alteração será registrada na auditoria.</p>`});
  if (!r) return;
  if (k==="min") cfg.min = pendente.min/100; else cfg.valor = pendente.valor;
  pendente[k] = null;
  registrarAud("REGRA", null, {antes, depois, detalhe:nome});
  atualizar(); rParams(); rRegras(); avisar(`${nome} alterado para ${depois}.`);
});
function rRegras(){
  $("regSetores").innerHTML = `<table class="tab tab-cartoes"><thead><tr><th scope="col">Setor</th><th scope="col">Palavras-chave</th><th scope="col">Documentos exigidos</th><th scope="col">Situação</th><th scope="col"><span class="sr">Ações</span></th></tr></thead><tbody>
    ${ORDEM.map(id=>{ const s = SETORES[id], ed = regEdit===id;
      return `<tr><td class="cel-princ" data-r="Setor">${tagSetor(id)}</td><td data-r="Palavras-chave"><span>${pl(s.palavras.length,"termo","termos")}</span><span class="sec">${esc(s.palavras.slice(0,4).join(", "))}${s.palavras.length>4?"…":""}</span></td>
        <td data-r="Documentos">${esc(s.documentos.join(", "))}</td><td data-r="Situação"><span class="tag st-fim">Ativa</span></td>
        <td class="acao"><button class="btn btn-sm" type="button" data-red="${id}" aria-expanded="${ed}">${ed ? "Fechar edição" : "Editar termos"}</button></td></tr>
        ${ed ? `<tr class="regra-ed"><td colspan="5"><div style="display:grid;gap:12px;padding:4px 0"><span class="rotulo">Palavras-chave de ${esc(s.nome)}</span>
          <div class="kws">${s.palavras.map((w,i)=>`<span class="kw">${esc(w)}<button type="button" data-rm="${id}:${i}" aria-label="Remover ${esc(w)}">${ico("i-x")}</button></span>`).join("")}</div>
          <form class="add-kw" data-add="${id}"><label class="sr" for="kw-${id}">Nova palavra-chave para ${esc(s.nome)}</label><input class="ctl" id="kw-${id}" placeholder="Nova palavra-chave" autocomplete="off"><button class="btn" type="submit">Adicionar</button></form>
          <p class="ajuda">Termos são comparados sem acento e sem diferença entre maiúsculas e minúsculas.</p></div></td></tr>` : ""}`; }).join("")}</tbody></table>`;
  $("regPrio").innerHTML = `<table class="tab"><thead><tr><th scope="col">Critério</th><th scope="col" class="n">Pontos</th></tr></thead><tbody>${URGENCIA.map(([w,p])=>`<tr><td>Texto menciona “${esc(w)}”</td><td class="n">+${p}</td></tr>`).join("")}<tr><td>Valor igual ou acima de ${brl(cfg.valor)}</td><td class="n">+${PESO_VALOR}</td></tr></tbody></table>`;
  const regs = auditoria.filter(a=>a.acao==="REGRA");
  $("histRegras").innerHTML = regs.length ? `<table class="tab tab-cartoes"><thead><tr><th scope="col">Horário</th><th scope="col">Regra</th><th scope="col">Valor anterior</th><th scope="col">Novo valor</th><th scope="col">Responsável</th></tr></thead><tbody>
    ${regs.map(a=>`<tr><td data-r="Horário">${hora(a.quando)}</td><td class="cel-princ" data-r="Regra">${esc(a.detalhe)}</td><td data-r="Anterior">${esc(a.antes||"—")}</td><td data-r="Novo">${esc(a.depois||"—")}</td><td data-r="Responsável">${esc(a.resp)}</td></tr>`).join("")}</tbody></table>`
    : vazio("Nenhuma alteração nesta sessão", "As alterações de parâmetros e palavras-chave aparecerão aqui.");
}
$("regSetores").addEventListener("click", e=>{
  const ed = e.target.closest("[data-red]"); if (ed){ regEdit = regEdit===ed.dataset.red ? null : ed.dataset.red; rRegras(); if (regEdit) $(`kw-${regEdit}`)?.focus(); return; }
  const b = e.target.closest("[data-rm]"); if (!b) return;
  const [id,i] = b.dataset.rm.split(":"), s = SETORES[id], idx = Number(i), w = s.palavras[idx];
  s.palavras.splice(idx,1); registrarAud("REGRA", null, {setor:id, antes:w, depois:"Removida", detalhe:`Palavra-chave de ${s.nome}`});
  atualizar(); rRegras(); $(`kw-${id}`)?.focus();
  avisar(`Termo “${w}” removido de ${s.nome}.`, ()=>{ s.palavras.splice(idx,0,w); registrarAud("REGRA", null, {setor:id, antes:"Removida", depois:w, detalhe:`Palavra-chave de ${s.nome} restaurada`}); atualizar(); rRegras(); });
});
$("regSetores").addEventListener("submit", e=>{
  e.preventDefault(); const f = e.target.closest("[data-add]"); if (!f) return;
  const inp = f.querySelector("input"), w = inp.value.trim().toLowerCase().replace(/\s+/g," "), id = f.dataset.add, s = SETORES[id];
  if (!w){ inp.focus(); return; }
  const dono = ORDEM.find(k=>SETORES[k].palavras.some(x=>norm(x)===norm(w)));
  if (dono){ avisar(`“${w}” já é termo de ${SETORES[dono].nome}.`, null, "erro"); inp.focus(); return; }
  s.palavras.push(w); registrarAud("REGRA", null, {setor:id, antes:"—", depois:w, detalhe:`Palavra-chave adicionada a ${s.nome}`});
  atualizar(); rRegras(); avisar(`Termo “${w}” adicionado a ${s.nome}.`); $(`kw-${id}`)?.focus();
});

/* =====================================================================
   CONTA (autenticação simulada)
   ===================================================================== */
function rConta(){
  $("avConta").textContent = usuario ? (usuario.sigla || iniciais(usuario.nome)) : "";
  $("nomeConta").textContent = usuario ? usuario.nome : "";
  $("perfilConta").textContent = usuario ? `${usuario.perfil} · ${usuario.setor}` : "";
  $("btnConta").setAttribute("aria-label", usuario ? `Conta de ${usuario.nome}` : "Conta");
  $("menuConta").innerHTML = usuario ? `<div class="menu-cab"><b>${esc(usuario.nome)}</b><span>${esc(usuario.email)}</span><span>${esc(usuario.perfil)} · ${esc(usuario.setor)}</span></div><div class="menu-sep"></div>
    <a class="menu-i" href="#cadastro">${ico("i-pessoa-mais")}Cadastrar usuário</a><a class="menu-i" href="#entrar">${ico("i-entrar")}Entrar com outra conta</a>
    <button class="menu-i" type="button" id="btnSair">${ico("i-sair")}Sair</button>` : "";
  $("pubVoltar").textContent = usuario ? "Voltar à área do servidor" : "Área do servidor";
}
document.addEventListener("click", e=>{ const o = e.target.closest("[data-olho]"); if (!o) return; const inp = $(o.dataset.olho), ver = inp.type==="password"; inp.type = ver ? "text" : "password"; o.setAttribute("aria-label", ver ? "Ocultar senha" : "Mostrar senha"); });
$("formEntrar").addEventListener("submit", e=>{
  e.preventDefault();
  const em = $("eEmail").value.trim(), s = $("eSenha").value;
  const ok = [erroCampo("eEmail", !em ? "Informe o e-mail institucional." : !emailOk(em) ? "E-mail inválido. Verifique o @ e o domínio." : ""), erroCampo("eSenha", !s ? "Informe a senha." : "")];
  if (ok.includes(false)) return;
  usuario = usuarios.find(x=>x.email.toLowerCase()===em.toLowerCase()) || {nome: em.split("@")[0].replace(/[._-]+/g," ").replace(/\b\w/g,c=>c.toUpperCase()), email:em, perfil:"Servidor", setor:"Não informado"};
  $("formEntrar").reset(); registrarAud("CONTA", null, {detalhe:"Entrada na área do servidor (autenticação simulada)."});
  rConta(); location.hash = "inicio"; avisar(`Sessão iniciada como ${usuario.nome}.`);
});
$("cSetor").innerHTML = ORDEM.map(id=>`<option>${esc(SETORES[id].nome)}</option>`).join("") + `<option>Todos os setores</option>`;
const regrasSenha = s => ({tam:s.length>=8, let:/[a-zA-Z]/.test(s), num:/\d/.test(s)});
$("cSenha").addEventListener("input", ()=>{ const r = regrasSenha($("cSenha").value); $$("#regrasSenha li").forEach(li=>li.classList.toggle("ok", r[li.dataset.r])); });
$("formCad").addEventListener("submit", e=>{
  e.preventDefault();
  const nome = $("cNome").value.trim(), em = $("cEmail").value.trim(), s = $("cSenha").value, s2 = $("cSenha2").value, r = regrasSenha(s);
  const ok = [erroCampo("cNome", nome.split(/\s+/).length<2 ? "Informe nome e sobrenome." : ""),
    erroCampo("cEmail", !emailOk(em) ? "Informe um e-mail válido." : usuarios.some(u=>u.email.toLowerCase()===em.toLowerCase()) ? "Já existe usuário com este e-mail." : ""),
    erroCampo("cSenha2", !(r.tam&&r.let&&r.num) ? "A senha não atende aos requisitos." : s!==s2 ? "As senhas não conferem." : "")];
  if (ok.includes(false)){ document.querySelector('#formCad [aria-invalid="true"]')?.focus(); return; }
  usuarios.push({nome, email:em, perfil:$("cPerfil").value, setor:$("cSetor").value});
  registrarAud("CONTA", null, {detalhe:`Usuário ${nome} cadastrado como ${$("cPerfil").value.toLowerCase()} (cadastro simulado).`});
  $("formCad").reset(); $$("#regrasSenha li").forEach(li=>li.classList.remove("ok"));
  avisar(`Usuário ${nome} cadastrado nesta sessão.`); $("eEmail").value = em; location.hash = "entrar";
});
$("formSenha").addEventListener("submit", e=>{
  e.preventDefault(); const em = $("sEmail").value.trim();
  if (!erroCampo("sEmail", !emailOk(em) ? "Informe o e-mail da conta." : "")) return;
  $("senhaOk").hidden = false; $("senhaOk").innerHTML = `${ico("i-check")}<span><b>Solicitação registrada</b>Em um ambiente real, ${esc(em)} receberia um link de redefinição. Nesta demonstração nenhum e-mail é enviado.</span>`;
});
