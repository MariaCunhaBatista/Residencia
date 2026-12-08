/* =====================================================================
   APLICAÇÃO: navegação, shell, simulação de entradas e inicialização
   ===================================================================== */
let telaAtual = "", painelAtual = "";
const ROTAS = {
  inicio:{tela:"visao", painel:"inicio", titulo:"Visão geral", trilha:["Operação interna","Visão geral"]},
  recentes:{tela:"visao", painel:"recentes", titulo:"Mesa de protocolo", trilha:["Operação interna","Visão geral","Mesa de protocolo"]},
  pendencias:{tela:"visao", painel:"pendencias", titulo:"Pendências", trilha:["Operação interna","Visão geral","Pendências"]},
  indicadores:{tela:"visao", painel:"indicadores", titulo:"Indicadores", trilha:["Operação interna","Visão geral","Indicadores"]},
  triagem:{tela:"triagem", titulo:"Triagem", trilha:["Operação interna","Triagem"]},
  setores:{tela:"setores", titulo:"Setores", trilha:["Operação interna","Setores"]},
  auditoria:{tela:"gestao", painel:"auditoria", titulo:"Auditoria", trilha:["Operação interna","Gestão","Auditoria"]},
  regras:{tela:"gestao", painel:"regras", titulo:"Regras de triagem", trilha:["Operação interna","Gestão","Regras de triagem"]},
  consulta:{tela:"consulta", publica:true, titulo:"Consulta de processos"},
  entrar:{tela:"entrar", publica:true, acesso:true, titulo:"Entrar"},
  cadastro:{tela:"cadastro", publica:true, acesso:true, titulo:"Cadastrar usuário"},
  senha:{tela:"senha", publica:true, acesso:true, titulo:"Recuperar acesso"}
};
const SECAO = {visao:"visao", triagem:"triagem", setores:"setores", gestao:"gestao"};

function rota(foco){
  let h = location.hash.slice(1); if (!ROTAS[h]) h = "inicio";
  if (!usuario && !ROTAS[h].publica){ location.replace("#entrar"); h = "entrar"; }
  const r = ROTAS[h];
  telaAtual = r.tela; painelAtual = r.painel || "";
  const interna = !r.publica;
  $("app").hidden = !interna; $("publico").hidden = r.tela!=="consulta"; $("acesso").hidden = !r.acesso;
  if (r.acesso) ["entrar","cadastro","senha"].forEach(t=>$("t-"+t).hidden = t!==r.tela);
  if (h==="senha"){ $("senhaOk").hidden = true; }
  document.title = `${r.titulo} · Rota · SEFAZ`;
  if (interna){
    $$(".tela").forEach(t=>t.classList.toggle("ativa", t.id==="t-"+r.tela));
    if (r.painel){ const sec = $("t-"+r.tela);
      $$(".painel", sec).forEach(p=>p.classList.toggle("ativo", p.id==="p-"+r.painel));
      $$(".abas a", sec).forEach(a=>a.dataset.p===r.painel ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current")); }
    $$("#latNav a").forEach(a=>a.dataset.sec===SECAO[r.tela] ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
    $("tituloPag").textContent = r.titulo;
    const destinos = {"Visão geral":"#inicio","Gestão":"#auditoria"};
    $("migalhas").innerHTML = r.trilha.map((t,i)=>i<r.trilha.length-1 && destinos[t] ? `<li><a href="${destinos[t]}">${esc(t)}</a></li>` : `<li${i===r.trilha.length-1?' aria-current="page"':""}>${esc(t)}</li>`).join("");
  }
  if (abertoId) fechar();
  fecharMenus(); fecharLateral(); rSel();
  if (!desfazerAtual) $("toast").classList.remove("v");
  window.scrollTo(0,0);
  if (h==="indicadores") requestAnimationFrame(desenharGrafico);
  if (h==="consulta") rConsExemplos();
  if (foco) (interna ? $("conteudo") : r.acesso ? $("acesso").querySelector("h1") : $("hPub"))?.focus?.({preventScroll:true});
  agendar();
}
window.addEventListener("hashchange", ()=>rota(true));

/* Navegação lateral: recolher e versão móvel */
const recolhida = () => $("app").classList.contains("recolhida");
function aplicarRecolhida(v){
  $("app").classList.toggle("recolhida", v);
  $("btnRecolher").setAttribute("aria-expanded", !v);
  $("btnRecolher").querySelector("span").textContent = v ? "Expandir menu" : "Recolher menu";
  $$("#latNav a").forEach(a=>a.title = v ? a.querySelector("span").textContent : "");
  try { localStorage.setItem("rotaLat", v ? "1" : "0"); } catch(e) {}
}
$("btnRecolher").addEventListener("click", ()=>aplicarRecolhida(!recolhida()));
function fecharLateral(){ $("app").classList.remove("lat-aberta"); $("btnMenu").setAttribute("aria-expanded","false"); }
$("btnMenu").addEventListener("click", ()=>{ const ab = !$("app").classList.contains("lat-aberta"); $("app").classList.toggle("lat-aberta", ab); $("btnMenu").setAttribute("aria-expanded", ab); if (ab) $("latNav").querySelector("a")?.focus(); });
$("veuLat").addEventListener("click", fecharLateral);

/* Menus do cabeçalho */
function fecharMenus(){ ["menuSino","menuConta"].forEach(id=>$(id).hidden = true); ["btnSino","btnConta"].forEach(id=>$(id).setAttribute("aria-expanded","false")); }
function alternarMenu(btn, menu){ const ab = $(menu).hidden; fecharMenus(); $(menu).hidden = !ab; $(btn).setAttribute("aria-expanded", ab); if (ab) $(menu).querySelector("a,button")?.focus(); }
$("btnSino").addEventListener("click", e=>{ e.stopPropagation(); alternarMenu("btnSino","menuSino"); });
$("btnConta").addEventListener("click", e=>{ e.stopPropagation(); alternarMenu("btnConta","menuConta"); });
$("menuConta").addEventListener("click", e=>{
  if (e.target.closest("#btnSair")){ registrarAud("CONTA", null, {detalhe:"Saída da área do servidor."}); usuario = null; fecharMenus(); rConta(); location.hash = "entrar"; avisar("Sessão encerrada."); return; }
  if (e.target.closest("a")) fecharMenus();
});
$("menuSino").addEventListener("click", e=>{ if (e.target.closest("a")) fecharMenus(); });
function rSino(){
  const ab = abertos(), rev = porSit(ab,"Aguardando revisão humana").length, pen = porSit(ab,"Pendente de documentação").length;
  $("sinoDot").hidden = !(rev+pen);
  $("btnSino").setAttribute("aria-label", rev+pen ? `Avisos: ${rev+pen} pendências` : "Avisos: nenhuma pendência");
  $("menuSino").innerHTML = `<div class="menu-cab"><b>Avisos</b><span>${rev+pen ? "Processos que exigem intervenção" : "Nenhuma pendência no momento"}</span></div>
    ${rev ? `<a class="menu-i" href="#pendencias">${ico("i-pessoa")}${pl(rev,"processo aguarda","processos aguardam")} revisão humana</a>` : ""}
    ${pen ? `<a class="menu-i" href="#pendencias">${ico("i-doc-alerta")}${pl(pen,"pendência documental","pendências documentais")}</a>` : ""}`;
  $("navRev").hidden = !rev; $("navRev").textContent = rev;
}

/* Tema claro e escuro */
const temaAtual = () => document.documentElement.dataset.theme==="dark" ? "dark" : "light";
function rTema(){ const esc_ = temaAtual()==="dark"; $("btnTema").innerHTML = ico(esc_ ? "i-sol" : "i-lua","ic-18"); $("btnTema").setAttribute("aria-label", esc_ ? "Ativar modo claro" : "Ativar modo escuro"); $("btnTema").title = esc_ ? "Modo claro" : "Modo escuro"; }
$("btnTema").addEventListener("click", ()=>{ const n = temaAtual()==="dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; try { localStorage.setItem("tema", n); } catch(e) {} rTema(); desenharGrafico(); });

/* Simulação de novas entradas (claramente identificada como simulação) */
let entradasAtivas = true, timerEnt = null;
function rEntradas(){
  const b = $("btnEntradas"), acabou = !CHEGADAS.length;
  b.setAttribute("aria-pressed", entradasAtivas && !acabou); b.disabled = acabou;
  $("entradasTxt").textContent = acabou ? "Simulação de entradas concluída" : entradasAtivas ? "Entradas simuladas ativas" : "Entradas simuladas pausadas";
  b.title = acabou ? "Todos os processos simulados já foram recebidos" : entradasAtivas ? "Pausar a chegada simulada de processos (só na Visão geral)" : "Retomar a chegada simulada de processos";
}
function agendar(){
  clearTimeout(timerEnt); rEntradas();
  if (!entradasAtivas || !usuario || telaAtual!=="visao" || document.hidden || !CHEGADAS.length) return;
  timerEnt = setTimeout(()=>{ const p = registrar(CHEGADAS.shift()); novoId = p.id; atualizar(); novoId = null; agendar(); }, 9000);
}
$("btnEntradas").addEventListener("click", ()=>{ entradasAtivas = !entradasAtivas; agendar(); avisar(entradasAtivas ? "Entradas simuladas retomadas." : "Entradas simuladas pausadas."); });
document.addEventListener("visibilitychange", agendar);

/* Interações globais */
document.addEventListener("click", e=>{
  if (!e.target.closest(".drop")) fecharMenus();
  const sb = e.target.closest("[data-sel]");
  if (sb){ e.stopPropagation(); const id = Number(sb.dataset.sel); sel.has(id) ? sel.delete(id) : sel.add(id); rQuadro(); document.querySelector(`[data-sel="${id}"]`)?.focus(); return; }
  const up = e.target.closest("[data-up]");
  if (up){ uplAlvo = {id:Number(up.dataset.up), doc:up.dataset.updoc}; $("upl").click(); return; }
  const cons = e.target.closest("[data-cons]");
  if (cons){ $("cNum").value = cons.dataset.cons; if (abertoId) fechar(); if (location.hash!=="#consulta") location.hash = "consulta"; consultar(cons.dataset.cons); return; }
  const ab = e.target.closest("[data-abrir]");
  if (ab && !e.target.closest("a")){
    if (e.shiftKey && ab.classList.contains("cart") && !ab.classList.contains("fim")){ const id = Number(ab.dataset.id); sel.has(id) ? sel.delete(id) : sel.add(id); rQuadro(); return; }
    abrir(ab.dataset.abrir);
  }
});
document.addEventListener("keydown", e=>{
  if (e.key==="Escape"){
    if ($("dlg").open) return;
    if (abertoId) return fechar();
    if (!$("menuSino").hidden || !$("menuConta").hidden) return fecharMenus();
    if ($("app").classList.contains("lat-aberta")) return fecharLateral();
    if (sel.size){ sel.clear(); rQuadro(); }
    return;
  }
  const alvo = e.target;
  if (alvo.matches?.("tr.clicavel") && (e.key==="Enter" || e.key===" ")){ e.preventDefault(); abrir(alvo.dataset.abrir); return; }
  if (alvo.matches?.(".cart")){
    if (e.key==="Enter" || e.key===" "){ e.preventDefault(); abrir(alvo.dataset.id); return; }
    const n = Number(e.key);
    if (n>=1 && n<=4){ const p = processos.find(x=>x.id===Number(alvo.dataset.id)); if (p && !p.concluido && p.setor!==ORDEM[n-1]) solicitarMovimento([p], ORDEM[n-1]).then(()=>document.querySelector(`.cart[data-id="${p.id}"]`)?.focus()); }
  }
  if (abertoId && e.key==="Tab"){
    const f = $$("#folha button:not(:disabled), #folha select, #folha input:not(:disabled), #folha a[href]"); if (!f.length) return;
    if (e.shiftKey && document.activeElement===f[0]){ e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement===f.at(-1)){ e.preventDefault(); f[0].focus(); }
  }
});

/* Atualização central: toda operação termina aqui */
function atualizar(){
  rVisao(); rMesaCompleta(); rPendencias(); rIndicadores(); rQuadro(); rAud(); rSino();
  if (!$("params").contains(document.activeElement)) rParams();
  if (!$("regSetores").contains(document.activeElement) || !document.activeElement.matches("input")) rRegras();
  $("fProt").value = numeroDe(seq);
  rConsExemplos();
  if (abertoId && !$("folha").contains(document.activeElement)){ const p = processos.find(x=>x.id===abertoId); if (p) rFolha(p); }
}

/* Inicialização */
try { aplicarRecolhida(localStorage.getItem("rotaLat")==="1"); } catch(e) { aplicarRecolhida(false); }
rTema(); rConta(); limparTriagem(); atualizar(); rota(false);
