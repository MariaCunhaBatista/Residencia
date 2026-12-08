/* =====================================================================
   COMPONENTES COMPARTILHADOS DE INTERFACE
   ===================================================================== */
const $ = id => document.getElementById(id);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ico = (id, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const hora = d => d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
const dataHora = d => `${d.toLocaleDateString("pt-BR")} ${hora(d)}`;
const dataCurta = d => d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"});
const pl = (n, um, varios) => `${n} ${n===1 ? um : varios}`;
const iniciais = n => n.split(/\s+/).filter(Boolean).map(w=>w[0]).join("").slice(0,2).toUpperCase();
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const reduz = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function decorrido(d){
  const m = Math.max(0, Math.round((Date.now()-d.getTime())/60000));
  if (m < 1) return "agora"; if (m < 60) return `há ${m} min`;
  const h = Math.floor(m/60), r = m%60; return r ? `há ${h} h ${r} min` : `há ${h} h`;
}

/* Etiquetas padronizadas */
const tagSituacao = (p, txt) => { const st = situacao(p), s = SITUACOES[st]; return `<span class="tag ${s.cls}">${ico(s.ic)}${esc(txt || st)}</span>`; };
const tagSituacaoNome = st => { const s = SITUACOES[st]; return `<span class="tag ${s.cls}">${ico(s.ic)}${esc(st)}</span>`; };
const tagPrio = pr => pr==="Alta" ? `<span class="pr pr-alta">${ico("i-cima")}Alta</span>` : pr==="Média" ? `<span class="pr pr-media">${ico("i-igual")}Média</span>` : `<span class="pr pr-normal">${ico("i-menos")}Normal</span>`;
const tagSetor = id => id ? `<span class="setor c-${SETORES[id].sigla}">${esc(SETORES[id].nome)}</span>` : `<span class="setor c-rev">A definir</span>`;
function celSetor(p){
  if (p.setor) return tagSetor(p.setor) + (p.decisao==="humana" ? `<span class="sec">Definido em revisão</span>` : "");
  return `<span class="setor c-rev">A definir</span><span class="sec">${p.analise.sugestao ? `Sugerido: ${esc(SETORES[p.analise.sugestao].nome)}` : "Sem sugestão"}</span>`;
}
/* Índice de confiança com marca do limite vigente */
function confianca(a, grande, revisado){
  if (a.semTermos) return grande ? `<div class="conf-g"><div class="conf"><b>—</b><span class="conf-barra" style="--lim:${a.limite}%"><i style="width:0"></i></span></div><div class="conf-leg"><span>${revisado ? "Sem termos reconhecidos: setor definido em revisão humana" : "Não calculado: sem termos reconhecidos"}</span><span>Limite ${a.limite}%</span></div></div>`
    : `<span class="conf" title="Sem termos reconhecidos"><b>—</b><span class="conf-barra" style="--lim:${a.limite}%"><i style="width:0"></i></span></span>`;
  const baixa = a.revisao;
  if (grande) return `<div class="conf-g"><div class="conf"><b>${a.conf}%</b><span class="conf-barra${baixa?" baixa":""}" style="--lim:${a.limite}%"><i style="width:${a.conf}%"></i></span></div>
    <div class="conf-leg"><span>${baixa ? (revisado ? "Abaixo do limite: setor definido em revisão humana" : "Abaixo do limite: requer revisão humana") : "Suficiente para encaminhamento automático"}</span><span>Limite ${a.limite}%</span></div></div>`;
  return `<span class="conf" title="${baixa ? "Abaixo" : "Igual ou acima"} do limite de ${a.limite}%"><b>${a.conf}%</b><span class="conf-barra${baixa?" baixa":""}" style="--lim:${a.limite}%"><i style="width:${a.conf}%"></i></span></span>`;
}
const vazio = (titulo, txt) => `<div class="vazio"><b>${esc(titulo)}</b>${txt ? `<span>${esc(txt)}</span>` : ""}</div>`;
const esqueletoLinhas = (n, cols) => `<table class="tab"><tbody>${Array.from({length:n},()=>`<tr>${Array.from({length:cols},(_, i)=>`<td><span class="esq" style="width:${[70,90,40,60,50][i%5]}%"></span></td>`).join("")}</tr>`).join("")}</tbody></table>`;

/* Aviso flutuante com opção de desfazer */
let tAviso, desfazerAtual = null;
function avisar(msg, desfazer, tipo){
  desfazerAtual = desfazer || null;
  $("toastTxt").textContent = msg; $("toastDesf").hidden = !desfazer;
  $("toast").classList.toggle("erro", tipo==="erro");
  $("toastIc").innerHTML = `<use href="#${tipo==="erro" ? "i-alerta" : "i-check"}"/>`;
  $("toast").classList.add("v");
  clearTimeout(tAviso); tAviso = setTimeout(()=>{ $("toast").classList.remove("v"); desfazerAtual = null; }, desfazer ? 7000 : 3200);
}
$("toastDesf").addEventListener("click", ()=>{ const f = desfazerAtual; desfazerAtual = null; $("toast").classList.remove("v"); if (f) f(); });

/* Diálogo de confirmação. Resolve com os valores do formulário ou null. */
function confirmar({titulo, corpo, ok = "Confirmar", perigo = false, validar}){
  return new Promise(res=>{
    const d = $("dlg");
    $("dlgTit").textContent = titulo; $("dlgCorpo").innerHTML = corpo; $("dlgOk").textContent = ok;
    $("dlgOk").className = perigo ? "btn btn-perigo" : "btn btn-pri";
    const aoFechar = () => {
      d.removeEventListener("close", aoFechar);
      if (d.returnValue!=="ok") return res(null);
      const dados = Object.fromEntries(new FormData($("dlgForm")));
      res(dados);
    };
    $("dlgOk").onclick = ev => { if (validar){ const erro = validar(new FormData($("dlgForm"))); if (erro){ ev.preventDefault(); const e = $("dlgErro"); if (e){ e.textContent = erro; e.hidden = false; } return; } } };
    d.addEventListener("close", aoFechar);
    d.returnValue = ""; d.showModal();
    setTimeout(()=>(d.querySelector("textarea,select,input") || $("dlgOk")).focus(), 30);
  });
}

/* Campo com mensagem de erro associada */
function erroCampo(id, msg){
  const el = $(id+"Err"); if (el){ el.innerHTML = msg ? `${ico("i-alerta")}${esc(msg)}` : ""; el.hidden = !msg; }
  $(id).setAttribute("aria-invalid", msg ? "true" : "false"); return !msg;
}
