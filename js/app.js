// ===================== ESTADO DA FICHA =====================
function freshState(){
  const proficienciasIniciais = [];
  Object.keys(SKILL_DEFS).forEach(categoria=>{
    SKILL_DEFS[categoria].forEach(([nome,attr])=>{
      proficienciasIniciais.push({nome, categoria, attr, nivel:0, custom:false});
    });
  });
  return {
    meta:{ nome:"", jogador:"", origemNome:"", origemJustificativa:"", conceito:"" },
    atributos:{ forca:0, destreza:0, constituicao:0, inteligencia:0, sabedoria:0, carisma:0 },
    recursos:{ pvAtual:null, exaustaoPontos:0, exaustaoNivel:0, movimento:"Médio",
               poGasto:0, maestriaGeralBonus:0, maestriaCombate:0, maestriaAgilidade:0,
               maestriaDevocao:0, maestriaArcanismo:0, maestriaConhecimento:0, ppBonus:0,
               ajustes:{vida:0, defesa:0, carga:0, mana:0} }, // ajustes manuais somados aos valores calculados
    recursosUso:[], // {nome, max, atual} — ex: Aparadas garantidas, Surto de Ação, Golpe da Sorte
    proficiencias:proficienciasIniciais, // {nome, categoria, attr, nivel, custom}
    proficienciasArma:[], // {tipo, nivel}
    proficienciasArmadura:[], // {tipo}
    tracosOrigem:[], // {nome, custo, categoria, efeito, custom}
    habilidades:[], // {nome, custo, caminho, tipo, efeito, custom}
    manobrasConhecidas:[], // {nome, efeito, custom}
    inventario:[], // {nome, peso, qtd, descricao, equipado}
    armas:[], // {nome, tipo, molde, categoria(corpo/distancia), danoTipo, nivelProf}
    armadura:{nome:"", molde:""},
    escudo:{nome:"", molde:""},
    moedas:{ouro:0, prata:0, cobre:0},
    conjuracao:{
      tipos:[], // Feiticeiro, Arcanista, Bruxo, Devoto
      dominiosMagicos:[], dominiosDivinos:[],
      elementosFeiticeiro:[], // {nome, efeito}
      verbosConhecidos:["Disparar","Irradiar","Mover","Persistir","Vincular","Concentrar"],
      feiticos:[], // {nome, nivel, custoMana, descricao}
      milagres:[], // {nome, dominio, descricao}
      boons:[], // {nome, tipo, descricao}
      manaAtual:null,
    },
    bio:{ historia:"", personalidade:"", ligacoes:"", notas:"" },
  };
}
let state = freshState();
let activeTab = "geral";

// ===================== CÁLCULOS DERIVADOS =====================
function derived(){
  const a = state.atributos;
  const adj = state.recursos.ajustes || {vida:0,defesa:0,carga:0,mana:0};
  const vidaMax = 6 + (2*a.constituicao) + Number(adj.vida||0);
  const defesa = 10 + a.destreza + Number(adj.defesa||0);
  const cargaMax = 10 + (a.forca*2) + Number(adj.carga||0);
  const manaMax = 1 + a.inteligencia + Number(adj.mana||0);
  const nivelMana = a.inteligencia;
  const pvAtual = state.recursos.pvAtual===null ? vidaMax : state.recursos.pvAtual;
  const manaAtual = state.conjuracao.manaAtual===null ? manaMax : state.conjuracao.manaAtual;
  return {vidaMax, defesa, cargaMax, manaMax, nivelMana, pvAtual, manaAtual};
}

function renderDerivedMini(d){
  const adj = state.recursos.ajustes || {vida:0,defesa:0,carga:0,mana:0};
  const row = (label, base, key, extra="")=>`
    <div class="drow"><span>${label}</span>
      <span><b>${base}</b><input type="number" class="adj-input" data-adj="${key}" value="${adj[key]||0}" title="Ajuste manual (soma ao valor calculado)">${extra}</span>
    </div>`;
  return row("Vida Máx.", d.vidaMax, "vida")
       + row("Defesa", d.defesa, "defesa")
       + row("Carga Máx.", d.cargaMax, "carga")
       + row("Mana Máx.", d.manaMax, "mana", ` <small style="color:var(--ink-faint);">Nv.${d.nivelMana}</small>`)
       + `<p class="hint" style="margin-top:6px;">O campinho ao lado de cada valor é um ajuste manual (some ou subtraia) — útil para bônus de itens, magias permanentes, etc.</p>`;
}
function bindDerivedMini(){
  document.querySelectorAll('.adj-input').forEach(inp=>{
    inp.addEventListener("change", e=>{
      if(!state.recursos.ajustes) state.recursos.ajustes = {vida:0,defesa:0,carga:0,mana:0};
      state.recursos.ajustes[e.target.dataset.adj] = Number(e.target.value)||0;
      render();
    });
  });
}

function poSpent(){
  return state.tracosOrigem.reduce((s,t)=>s+Number(t.custo||0),0);
}
function poNegative(){
  return state.tracosOrigem.filter(t=>t.custo<0).reduce((s,t)=>s+t.custo,0);
}
function maestriaSpentFor(caminho){
  return state.habilidades.filter(h=>h.caminho===caminho).reduce((s,h)=>s+Number(h.custo||0),0);
}
function ppSpent(){
  return state.proficiencias.reduce((s,p)=>{
    const div = (p.categoria==="Conhecimento"||p.categoria==="Idioma") ? 2 : 1;
    return s + Math.ceil(Number(p.nivel||0)/div);
  },0) + state.proficienciasArma.reduce((s,p)=>s+Number(p.nivel||0),0)
    + state.proficienciasArmadura.length; // armadura = 1pp cada tipo (binário simplificado)
}

// ===================== RENDER: VITALS BAR =====================
function renderVitals(){
  const d = derived();
  const el = document.getElementById("vitals");
  el.innerHTML = `
    <div class="vital ${d.pvAtual<=d.vidaMax*0.3?'warn':''}">
      <div class="label">Vida</div>
      <div class="value"><input type="number" value="${d.pvAtual}" style="width:44px;background:transparent;border:none;color:inherit;font-family:inherit;font-size:inherit;padding:0;" id="pvInput"> <small>/ ${d.vidaMax}</small></div>
    </div>
    <div class="vital"><div class="label">Defesa</div><div class="value">${d.defesa}</div></div>
    <div class="vital"><div class="label">Carga Máx.</div><div class="value">${d.cargaMax}</div></div>
    <div class="vital ${d.manaMax>0?'good':''}"><div class="label">Mana</div>
      <div class="value"><input type="number" value="${d.manaAtual}" style="width:38px;background:transparent;border:none;color:inherit;font-family:inherit;font-size:inherit;padding:0;" id="manaInput"> <small>/ ${d.manaMax} (Nv.${d.nivelMana})</small></div>
    </div>
    <div class="vital"><div class="label">Movimento</div><div class="value" style="font-size:.9rem;">${state.recursos.movimento}</div></div>
    <div class="vital ${state.recursos.exaustaoNivel>0?'warn':''}"><div class="label">Exaustão</div>
      <div class="value">Nv.${state.recursos.exaustaoNivel} <small>(${state.recursos.exaustaoPontos}/5)</small></div>
    </div>
    <div class="vital"><div class="label">PA / turno</div><div class="value">3</div></div>
  `;
  document.getElementById("pvInput").addEventListener("change", e=>{ state.recursos.pvAtual = Number(e.target.value); });
  document.getElementById("manaInput").addEventListener("change", e=>{ state.conjuracao.manaAtual = Number(e.target.value); });
}

// ===================== HELPERS DE UI =====================
function el(html){ const t=document.createElement("template"); t.innerHTML=html.trim(); return t.content.firstChild; }
function optionsHtml(arr, selected){
  return arr.map(v=>`<option value="${v}" ${v===selected?'selected':''}>${v}</option>`).join("");
}

// ===================== PÁGINA: GERAL =====================
function renderGeral(){
  const a = state.atributos;
  const d = derived();
  const attrList = [["forca","FOR",`Carga 10+(FORx2)=${d.cargaMax}`],
    ["destreza","DES",`Defesa 10+DES=${d.defesa}`],
    ["constituicao","CON",`Vida 6+(CONx2)=${d.vidaMax}`],
    ["inteligencia","INT",`Mana 1+INT=${d.manaMax} · Nv${d.nivelMana}`],
    ["sabedoria","SAB","Perícias práticas"],
    ["carisma","CAR","Perícias sociais"]];

  const attrsHtml = attrList.map(([k,label,note])=>`
    <div class="attr-box" title="${note}">
      <label>${label}</label>
      <input type="number" value="${a[k]}" data-attr="${k}">
    </div>`).join("");

  const poNeg = poNegative();
  const poBudget = 5 + Math.min(3, Math.abs(poNeg));
  const spent = poSpent();

  document.getElementById("panel-geral").innerHTML = `
    <h2 class="section-title">Geral</h2>

    <div class="header-strip">
      <div class="stat-box"><span class="box-tab">Identidade</span>
        <div class="grid two" style="gap:8px;">
          <div><label class="field-label">Jogador</label><input type="text" id="metaJogador" value="${state.meta.jogador}"></div>
          <div><label class="field-label">Conceito</label><input type="text" id="metaConceito" value="${state.meta.conceito}" placeholder="ex: guerreira exilada"></div>
        </div>
      </div>
      <div class="stat-box"><span class="box-tab">Origem</span>
        <label class="field-label">Nome da Origem</label>
        <input type="text" id="metaOrigemNome" value="${state.meta.origemNome}" placeholder="ex: Filho das Brumas">
      </div>
      <div class="stat-box"><span class="box-tab">Movimento</span>
        <select id="movimentoSelect">${optionsHtml(["Corpo a corpo","Curto","Médio","Longo","Muito Longo"], state.recursos.movimento)}</select>
      </div>
      <div class="stat-box"><span class="box-tab">Exaustão</span>
        <div style="display:flex;gap:6px;">
          <div><label class="field-label" style="font-size:.6rem;">Nível</label><input type="number" id="exNivel" min="0" max="5" value="${state.recursos.exaustaoNivel}" style="width:46px;text-align:center;"></div>
          <div><label class="field-label" style="font-size:.6rem;">Pts/5</label><input type="number" id="exPontos" min="0" max="5" value="${state.recursos.exaustaoPontos}" style="width:46px;text-align:center;"></div>
        </div>
      </div>
    </div>

    <div class="dashboard">
      <div class="col-4">
        <div class="stat-box"><span class="box-tab">Atributos</span>
          <p class="hint" style="margin-top:6px;">6+1d4 pts · Min -1 / Máx 4 (5 via traços)</p>
          <div class="attr-mini">${attrsHtml}</div>
          <div class="derived-mini" id="derivedMiniBlock">${renderDerivedMini(d)}</div>
        </div>

        <div class="stat-box" style="margin-top:12px;"><span class="box-tab">Justificativa da Origem</span>
          <textarea id="metaOrigemJust" style="min-height:90px;margin-top:6px;">${state.meta.origemJustificativa}</textarea>
        </div>

        <div class="stat-box" style="margin-top:12px;"><span class="box-tab">Proficiência — Armas</span>
          <div id="weaponProfWrap">${renderWeaponProfTable()}</div>
        </div>

        <div class="stat-box" style="margin-top:12px;"><span class="box-tab">Proficiência — Armaduras</span>
          <div id="armorProfWrap">${renderArmorProfTable()}</div>
        </div>
      </div>

      <div class="col-8">
        <div class="stat-box"><span class="box-tab">Perícias, Conhecimento, Resistências, Ofícios &amp; Idiomas</span>
          <div class="budget" style="margin-top:8px;margin-bottom:6px;">
            <div class="budget-box"><div class="lbl">PP disponíveis</div><div class="num">3 + <input type="number" id="ppBonus" value="${state.recursos.ppBonus}" style="width:30px;background:none;border:none;color:inherit;font-family:inherit;padding:0;"></div></div>
            <div class="budget-box"><div class="lbl">PP gastos</div><div class="num ${ppSpent()>3+Number(state.recursos.ppBonus)?'over':''}">${ppSpent()}</div></div>
          </div>
          <div id="skillsPanelWrap">${renderSkillsPanel()}</div>
        </div>

        <div class="stat-box" style="margin-top:12px;"><span class="box-tab">Traços de Origem</span>
          <div class="budget" style="margin-top:8px;">
            <div class="budget-box"><div class="lbl">PO disponíveis</div><div class="num">${poBudget}</div></div>
            <div class="budget-box"><div class="lbl">PO gastos</div><div class="num ${spent>poBudget?'over':''}">${spent}</div></div>
            <div class="budget-box"><div class="lbl">Negativos</div><div class="num">${poNeg} / -3</div></div>
          </div>
          <div id="originTraitsWrap">${renderOriginTraitsPicker()}</div>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-attr]').forEach(inp=>{
    inp.addEventListener("input", e=>{
      state.atributos[e.target.dataset.attr] = Number(e.target.value)||0;
      renderVitals();
      // atualiza só os números derivados sem re-renderizar o form inteiro (evita perder o foco)
      const d = derived();
      const dm = document.getElementById("derivedMiniBlock");
      if(dm){ dm.innerHTML = renderDerivedMini(d); bindDerivedMini(); }
    });
    inp.addEventListener("change", ()=>{ render(); }); // reordena/recalcula tudo (ex: bônus de perícia) e atualiza a barra de vitais ao sair do campo
  });
  bindDerivedMini();
  document.getElementById("metaJogador").addEventListener("input", e=>state.meta.jogador=e.target.value);
  document.getElementById("metaConceito").addEventListener("input", e=>state.meta.conceito=e.target.value);
  document.getElementById("metaOrigemNome").addEventListener("input", e=>{state.meta.origemNome=e.target.value; updateSubline();});
  document.getElementById("metaOrigemJust").addEventListener("input", e=>state.meta.origemJustificativa=e.target.value);
  document.getElementById("movimentoSelect").addEventListener("change", e=>{state.recursos.movimento=e.target.value; renderVitals();});
  document.getElementById("exNivel").addEventListener("change", e=>{state.recursos.exaustaoNivel=Number(e.target.value); renderVitals();});
  document.getElementById("exPontos").addEventListener("change", e=>{state.recursos.exaustaoPontos=Number(e.target.value); renderVitals();});
  document.getElementById("ppBonus").addEventListener("change", e=>{state.recursos.ppBonus=Number(e.target.value); renderGeral();});

  bindSkillsPanel();
  bindWeaponProfTable();
  bindArmorProfTable();
  bindOriginTraitsPicker();
}

// ---------- Pip widget ----------
function pipsHtml(level, max, extraAttrs){
  let html = `<span class="pip-row" ${extraAttrs}>`;
  for(let i=0;i<max;i++){
    html += `<span class="pip ${i<level?'filled':''}" data-pip-i="${i}"></span>`;
  }
  html += `</span>`;
  return html;
}

// ---------- Skills panel (todas as perícias sempre visíveis, com pips) ----------
function renderSkillsPanel(){
  const groups = ["Perícias","Conhecimento","Resistência","Ofício","Idioma"];
  let html = `<div class="skills-panel">`;
  let colBuffers = ["",""];
  let colIdx = 0;
  groups.forEach(g=>{
    const entries = state.proficiencias.map((p,i)=>({...p,i})).filter(p=>p.categoria===g);
    if(entries.length===0) return;
    let block = `<div class="skill-group"><div class="skill-group-title">${g}</div>`;
    entries.forEach(p=>{
      const max = g==="Idioma" ? 2 : 5;
      const bonus = (p.attr ? Number(a_state_attr(p.attr)) : 0) + p.nivel*2;
      block += `<div class="skill-row">
        <span class="sk-attr">${p.attr ? ATTR_ABBR[p.attr] : ""}</span>
        <span class="sk-name">${p.nome}${p.custom?' <span class="pill" style="padding:0 4px;">custom</span>':''}</span>
        ${pipsHtml(p.nivel, max, `data-prof-i="${p.i}"`)}
        <span class="sk-bonus">${p.attr?(bonus>=0?'+':'')+bonus:('Nv.'+p.nivel)}</span>
        ${p.custom?`<span class="sk-del" data-prof-del="${p.i}">✕</span>`:'<span style="width:12px;display:inline-block;"></span>'}
      </div>`;
    });
    block += `</div>`;
    colBuffers[colIdx] += block;
    colIdx = colIdx===0?1:0;
  });
  html += `<div>${colBuffers[0]}</div><div>${colBuffers[1]}</div>`;
  html += `</div>`;

  html += `<details class="add-form"><summary>+ Adicionar perícia/ofício/idioma customizado</summary>
    <div class="fields">
      <div><label class="field-label">Nome</label><input type="text" id="newProfNome"></div>
      <div><label class="field-label">Categoria</label><select id="newProfCat">${optionsHtml(["Perícias","Conhecimento","Resistência","Ofício","Idioma"])}</select></div>
      <div><label class="field-label">Atributo</label><select id="newProfAttr"><option value="">—</option>${optionsHtml(Object.keys(ATTR_ABBR))}</select></div>
      <button class="btn accent" id="btnAddProf">Adicionar</button>
    </div>
  </details>`;
  return html;
}
function a_state_attr(key){ return state.atributos[key] || 0; }

function bindSkillsPanel(){
  document.querySelectorAll('.pip-row[data-prof-i]').forEach(row=>{
    const idx = Number(row.dataset.profI);
    row.querySelectorAll('.pip').forEach(pip=>{
      pip.addEventListener("click", ()=>{
        const i = Number(pip.dataset.pipI);
        const cur = state.proficiencias[idx].nivel;
        state.proficiencias[idx].nivel = (cur===i+1) ? i : i+1;
        renderGeral();
      });
    });
  });
  document.querySelectorAll('[data-prof-del]').forEach(btn=>{
    btn.addEventListener("click", e=>{
      state.proficiencias.splice(Number(e.target.dataset.profDel),1);
      renderGeral();
    });
  });
  const btn = document.getElementById("btnAddProf");
  if(btn) btn.addEventListener("click", ()=>{
    const nome = document.getElementById("newProfNome").value.trim();
    if(!nome) return;
    const attrVal = document.getElementById("newProfAttr").value;
    state.proficiencias.push({nome, categoria:document.getElementById("newProfCat").value,
      attr: attrVal || null, nivel:0, custom:true});
    renderGeral();
  });
}

function renderWeaponProfTable(){
  const rows = state.proficienciasArma.map((p,i)=>`
    <div class="skill-row">
      <span class="sk-name">${p.tipo}</span>
      ${pipsHtml(p.nivel, 5, `data-warm-i="${i}"`)}
      <span class="sk-bonus">+${p.nivel*2}</span>
      <span class="sk-del" data-warm-del="${i}">✕</span>
    </div>`).join("");
  return `${rows || '<p class="empty-note">Nenhuma.</p>'}
    <details class="add-form"><summary>+ Adicionar</summary>
      <div class="fields" style="grid-template-columns:1fr auto;">
        <div><label class="field-label">Tipo</label><select id="newWeaponType">${optionsHtml(WEAPON_TYPES)}</select></div>
        <button class="btn accent" id="btnAddWeaponProf">Adicionar</button>
      </div></details>`;
}
function bindWeaponProfTable(){
  document.querySelectorAll('.pip-row[data-warm-i]').forEach(row=>{
    const idx = Number(row.dataset.warmI);
    row.querySelectorAll('.pip').forEach(pip=>{
      pip.addEventListener("click", ()=>{
        const i = Number(pip.dataset.pipI);
        const cur = state.proficienciasArma[idx].nivel;
        state.proficienciasArma[idx].nivel = (cur===i+1) ? i : i+1;
        renderGeral();
      });
    });
  });
  document.querySelectorAll('[data-warm-del]').forEach(btn=>btn.addEventListener("click", e=>{
    state.proficienciasArma.splice(Number(e.target.dataset.warmDel),1); renderGeral();
  }));
  const btn = document.getElementById("btnAddWeaponProf");
  if(btn) btn.addEventListener("click", ()=>{
    state.proficienciasArma.push({tipo:document.getElementById("newWeaponType").value, nivel:0});
    renderGeral();
  });
}

function renderArmorProfTable(){
  const rows = state.proficienciasArmadura.map((p,i)=>`
    <div class="skill-row"><span class="sk-name">${p.tipo}</span><span class="sk-del" data-armorp-del="${i}">✕</span></div>`).join("");
  return `${rows || '<p class="empty-note">Nenhuma.</p>'}
    <details class="add-form"><summary>+ Adicionar</summary>
      <div class="fields" style="grid-template-columns:1fr auto;">
        <div><label class="field-label">Categoria</label><select id="newArmorType">${optionsHtml(["Leve","Média","Pesada","Escudos"])}</select></div>
        <button class="btn accent" id="btnAddArmorProf">Adicionar</button>
      </div></details>`;
}
function bindArmorProfTable(){
  document.querySelectorAll('[data-armorp-del]').forEach(btn=>btn.addEventListener("click", e=>{
    state.proficienciasArmadura.splice(Number(e.target.dataset.armorpDel),1); renderGeral();
  }));
  const btn = document.getElementById("btnAddArmorProf");
  if(btn) btn.addEventListener("click", ()=>{
    state.proficienciasArmadura.push({tipo:document.getElementById("newArmorType").value});
    renderGeral();
  });
}


// ===================== ACORDEÃO (helper genérico) =====================
// items: [{title, tag, tagMuted, body, delAttr}]
function accordionHtml(items, emptyMsg){
  if(items.length===0) return `<p class="empty-note">${emptyMsg}</p>`;
  const rows = items.map((it,i)=>`
    <div class="acc-item" data-acc-item="${i}">
      <button type="button" class="acc-head" data-acc-toggle="${i}">
        <span class="acc-name">${it.title}</span>
        <span class="acc-tag ${it.tagMuted?'muted':''}">${it.tag}</span>
        <span class="acc-chevron">⌄</span>
      </button>
      <div class="acc-body" hidden>
        <p>${it.body}</p>
        ${it.delAttr ? `<div class="acc-actions"><button class="btn small danger" ${it.delAttr}>remover</button></div>` : ""}
      </div>
    </div>`).join("");
  return `<div class="acc-list">${rows}</div>`;
}
function bindAccordion(container){
  container.querySelectorAll('[data-acc-toggle]').forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const item = btn.closest('.acc-item');
      const body = item.querySelector('.acc-body');
      const isOpen = item.classList.toggle('open');
      body.hidden = !isOpen;
    });
  });
}

function renderOriginTraitsPicker(){
  let html = `<div class="reference">Categorias: Tipo de Corpo, Movimentação, Membros Especiais, Armas Naturais, Traços Sociais, Adaptação, Gerais — e Negativos à parte (teto de -3 acumulados).</div>`;
  const items = state.tracosOrigem.map((t,i)=>({
    title: t.nome + (t.custom?' 🛠':''),
    tag: `${t.categoria} · ${t.custo>0?'+':''}${t.custo}`,
    body: t.efeito || "<em>Sem descrição.</em>",
    delAttr: `data-trait-del="${i}"`,
  }));
  html += accordionHtml(items, "Nenhum traço selecionado ainda.");

  const catOptions = Object.keys(ORIGIN_TRAITS);
  html += `<details class="add-form"><summary>+ Adicionar traço (da lista ou customizado)</summary>
    <div class="fields wide">
      <div><label class="field-label">Categoria</label><select id="traitCat">${optionsHtml(catOptions)}</select></div>
    </div>
    <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Traço pré-definido</label><select id="traitPreset"></select></div></div>
    <div class="fields" style="margin-top:8px;">
      <div><label class="field-label">Nome (se customizado)</label><input type="text" id="traitCustomName"></div>
      <div><label class="field-label">Custo</label><input type="number" id="traitCustomCost" value="1"></div>
      <div><label class="field-label">Efeito</label><input type="text" id="traitCustomEffect"></div>
      <button class="btn accent" id="btnAddTrait">Adicionar</button>
    </div>
  </details>`;
  return html;
}
function bindOriginTraitsPicker(){
  const catSel = document.getElementById("traitCat");
  const presetSel = document.getElementById("traitPreset");
  function fillPresets(){
    const cat = catSel.value;
    const list = ORIGIN_TRAITS[cat]||[];
    presetSel.innerHTML = `<option value="">— nenhum (usar customizado abaixo) —</option>` +
      list.map((t,idx)=>`<option value="${idx}">${t[0]} (${t[1]>0?'+':''}${t[1]})</option>`).join("");
  }
  if(catSel){ fillPresets(); catSel.addEventListener("change", fillPresets); }
  document.querySelectorAll('[data-trait-del]').forEach(btn=>btn.addEventListener("click", e=>{
    state.tracosOrigem.splice(Number(e.target.dataset.traitDel),1); render();
  }));
  const btn = document.getElementById("btnAddTrait");
  if(btn) btn.addEventListener("click", ()=>{
    const cat = catSel.value;
    const presetIdx = presetSel.value;
    if(presetIdx!==""){
      const t = ORIGIN_TRAITS[cat][Number(presetIdx)];
      state.tracosOrigem.push({nome:t[0], custo:t[1], categoria:cat, efeito:t[2], custom:false});
    } else {
      const nome = document.getElementById("traitCustomName").value.trim();
      if(!nome) return;
      state.tracosOrigem.push({nome, custo:Number(document.getElementById("traitCustomCost").value)||0,
        categoria:cat, efeito:document.getElementById("traitCustomEffect").value, custom:true});
    }
    render();
  });
  bindAccordion(document);
}

function updateSubline(){
  document.getElementById("charSubline").textContent = state.meta.origemNome ? state.meta.origemNome : "Origem não definida";
  document.getElementById("topbarNameText").textContent = state.meta.nome ? state.meta.nome : "Personagem sem nome";
  document.getElementById("topbarOrigin").textContent = state.meta.origemNome ? state.meta.origemNome : "Origem não definida";
}

// ===================== PÁGINA: INVENTÁRIO =====================
function renderInventario(){
  const cargaUsada = state.inventario.reduce((s,i)=>s+(Number(i.peso||0)*Number(i.qtd||1)),0);
  const d = derived();

  const armasRows = state.armas.map((w,i)=>{
    const moldeSrc = w.categoria==="Distância" ? RANGED_MOLDS : MELEE_MOLDS;
    const m = moldeSrc[w.molde];
    return `<tr>
      <td><input type="text" value="${w.nome}" data-arma-nome="${i}"></td>
      <td>${w.tipo}</td>
      <td>${w.categoria}</td>
      <td>${w.molde}</td>
      <td>${m?m.dano:"-"}</td>
      <td>${m?m.props.join(", "):"-"}</td>
      <td><select data-arma-dano="${i}">${optionsHtml([].concat(...Object.values(DAMAGE_TYPES)), w.danoTipo)}</select></td>
      <td><button class="btn small danger" data-arma-del="${i}">remover</button></td>
    </tr>`;
  }).join("");

  const invRows = state.inventario.map((it,i)=>`
    <tr>
      <td><input type="text" value="${it.nome}" data-inv-nome="${i}"></td>
      <td><input type="number" value="${it.peso}" data-inv-peso="${i}" style="width:60px;"></td>
      <td><input type="number" value="${it.qtd}" data-inv-qtd="${i}" style="width:50px;"></td>
      <td><input type="text" value="${it.descricao||''}" data-inv-desc="${i}"></td>
      <td><input type="checkbox" ${it.equipado?'checked':''} data-inv-equip="${i}"></td>
      <td><button class="btn small danger" data-inv-del="${i}">remover</button></td>
    </tr>`).join("");

  document.getElementById("panel-inventario").innerHTML = `
    <h2 class="section-title">Inventário</h2>

    <div class="budget">
      <div class="budget-box"><div class="lbl">Carga usada</div><div class="num ${cargaUsada>d.cargaMax?'over':''}">${cargaUsada}</div></div>
      <div class="budget-box"><div class="lbl">Carga máxima</div><div class="num">${d.cargaMax}</div></div>
      <div class="budget-box"><div class="lbl">Moedas</div><div class="num">
        <input type="number" id="moedaOuro" value="${state.moedas.ouro}" style="width:44px;background:none;border:none;color:inherit;font-family:inherit;padding:0;">O
        <input type="number" id="moedaPrata" value="${state.moedas.prata}" style="width:44px;background:none;border:none;color:inherit;font-family:inherit;padding:0;">P
        <input type="number" id="moedaCobre" value="${state.moedas.cobre}" style="width:44px;background:none;border:none;color:inherit;font-family:inherit;padding:0;">C
      </div></div>
    </div>

    <h3 class="sub-title">Armas (moldes)</h3>
    <table class="list-table">
      <thead><tr><th>Nome</th><th>Tipo</th><th>Categoria</th><th>Molde</th><th>Dano</th><th>Propriedades</th><th>Tipo de Dano</th><th></th></tr></thead>
      <tbody>${armasRows || '<tr><td colspan="8" class="empty-note">Nenhuma arma adicionada.</td></tr>'}</tbody>
    </table>
    <details class="add-form"><summary>+ Adicionar arma</summary>
      <div class="fields">
        <div><label class="field-label">Nome</label><input type="text" id="newArmaNome" placeholder="ex: Espada Curta"></div>
        <div><label class="field-label">Tipo</label><select id="newArmaTipo">${optionsHtml(WEAPON_TYPES)}</select></div>
        <div><label class="field-label">Categoria</label><select id="newArmaCategoria"><option>Corpo a corpo</option><option>Distância</option></select></div>
        <div><label class="field-label">Molde</label><select id="newArmaMolde"></select></div>
      </div>
      <div class="fields" style="margin-top:8px;">
        <div><label class="field-label">Tipo de Dano</label><select id="newArmaDanoTipo">${optionsHtml([].concat(...Object.values(DAMAGE_TYPES)))}</select></div>
        <div></div><div></div>
        <button class="btn accent" id="btnAddArma">Adicionar</button>
      </div>
    </details>

    <h3 class="sub-title">Armadura e Escudo</h3>
    <div class="card grid two">
      <div>
        <label class="field-label">Armadura equipada</label>
        <input type="text" id="armaduraNome" value="${state.armadura.nome}" placeholder="Nome da armadura" style="margin-bottom:6px;">
        <select id="armaduraMolde">${optionsHtml(["", ...Object.keys(ARMOR_MOLDS)], state.armadura.molde)}</select>
        ${state.armadura.molde ? `<div class="derived" style="margin-top:6px;">Defesa +${ARMOR_MOLDS[state.armadura.molde].defesa} — ${ARMOR_MOLDS[state.armadura.molde].nota}</div>` : ""}
      </div>
      <div>
        <label class="field-label">Escudo equipado</label>
        <input type="text" id="escudoNome" value="${state.escudo.nome}" placeholder="Nome do escudo" style="margin-bottom:6px;">
        <select id="escudoMolde">${optionsHtml(["", ...Object.keys(SHIELD_MOLDS)], state.escudo.molde)}</select>
        ${state.escudo.molde ? `<div class="derived" style="margin-top:6px;">Defesa +${SHIELD_MOLDS[state.escudo.molde].defesa} — ${SHIELD_MOLDS[state.escudo.molde].nota}</div>` : ""}
      </div>
    </div>

    <h3 class="sub-title">Itens Gerais</h3>
    <table class="list-table">
      <thead><tr><th>Nome</th><th>Peso</th><th>Qtd.</th><th>Descrição</th><th>Equipado</th><th></th></tr></thead>
      <tbody>${invRows || '<tr><td colspan="6" class="empty-note">Nenhum item ainda.</td></tr>'}</tbody>
    </table>
    <details class="add-form"><summary>+ Adicionar item</summary>
      <div class="fields">
        <div><label class="field-label">Nome</label><input type="text" id="newInvNome"></div>
        <div><label class="field-label">Peso</label><input type="number" id="newInvPeso" value="1"></div>
        <div><label class="field-label">Quantidade</label><input type="number" id="newInvQtd" value="1"></div>
        <button class="btn accent" id="btnAddInv">Adicionar</button>
      </div>
      <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Descrição</label><input type="text" id="newInvDesc"></div></div>
    </details>
  `;

  // molde options depend on categoria
  function refreshMoldeOptions(){
    const cat = document.getElementById("newArmaCategoria").value;
    const molds = cat==="Distância" ? RANGED_MOLDS : MELEE_MOLDS;
    document.getElementById("newArmaMolde").innerHTML = optionsHtml(Object.keys(molds));
  }
  document.getElementById("newArmaCategoria").addEventListener("change", refreshMoldeOptions);
  refreshMoldeOptions();

  document.getElementById("btnAddArma").addEventListener("click", ()=>{
    const nome = document.getElementById("newArmaNome").value.trim();
    if(!nome) return;
    state.armas.push({
      nome, tipo:document.getElementById("newArmaTipo").value,
      categoria:document.getElementById("newArmaCategoria").value,
      molde:document.getElementById("newArmaMolde").value,
      danoTipo:document.getElementById("newArmaDanoTipo").value,
    });
    renderInventario();
  });
  document.querySelectorAll('[data-arma-del]').forEach(b=>b.addEventListener("click", e=>{
    state.armas.splice(Number(e.target.dataset.armaDel),1); renderInventario();
  }));
  document.querySelectorAll('[data-arma-nome]').forEach(inp=>inp.addEventListener("change", e=>{
    state.armas[Number(e.target.dataset.armaNome)].nome = e.target.value;
  }));
  document.querySelectorAll('[data-arma-dano]').forEach(sel=>sel.addEventListener("change", e=>{
    state.armas[Number(e.target.dataset.armaDano)].danoTipo = e.target.value;
  }));

  document.getElementById("armaduraNome").addEventListener("input", e=>state.armadura.nome=e.target.value);
  document.getElementById("armaduraMolde").addEventListener("change", e=>{state.armadura.molde=e.target.value; renderInventario();});
  document.getElementById("escudoNome").addEventListener("input", e=>state.escudo.nome=e.target.value);
  document.getElementById("escudoMolde").addEventListener("change", e=>{state.escudo.molde=e.target.value; renderInventario();});

  document.getElementById("moedaOuro").addEventListener("change", e=>state.moedas.ouro=Number(e.target.value));
  document.getElementById("moedaPrata").addEventListener("change", e=>state.moedas.prata=Number(e.target.value));
  document.getElementById("moedaCobre").addEventListener("change", e=>state.moedas.cobre=Number(e.target.value));

  document.getElementById("btnAddInv").addEventListener("click", ()=>{
    const nome = document.getElementById("newInvNome").value.trim();
    if(!nome) return;
    state.inventario.push({nome, peso:Number(document.getElementById("newInvPeso").value)||0,
      qtd:Number(document.getElementById("newInvQtd").value)||1, descricao:document.getElementById("newInvDesc").value, equipado:false});
    renderInventario();
  });
  document.querySelectorAll('[data-inv-del]').forEach(b=>b.addEventListener("click", e=>{
    state.inventario.splice(Number(e.target.dataset.invDel),1); renderInventario();
  }));
  document.querySelectorAll('[data-inv-nome]').forEach(i=>i.addEventListener("change", e=>{state.inventario[Number(e.target.dataset.invNome)].nome=e.target.value;}));
  document.querySelectorAll('[data-inv-peso]').forEach(i=>i.addEventListener("change", e=>{state.inventario[Number(e.target.dataset.invPeso)].peso=Number(e.target.value); renderInventario();}));
  document.querySelectorAll('[data-inv-qtd]').forEach(i=>i.addEventListener("change", e=>{state.inventario[Number(e.target.dataset.invQtd)].qtd=Number(e.target.value); renderInventario();}));
  document.querySelectorAll('[data-inv-desc]').forEach(i=>i.addEventListener("change", e=>{state.inventario[Number(e.target.dataset.invDesc)].descricao=e.target.value;}));
  document.querySelectorAll('[data-inv-equip]').forEach(i=>i.addEventListener("change", e=>{state.inventario[Number(e.target.dataset.invEquip)].equipado=e.target.checked;}));
}

// ===================== PÁGINA: HABILIDADES, TRAÇOS E MANOBRAS =====================
let habilidadesSubtab = "habilidades";
function renderHabilidades(){
  const caminhos = Object.keys(PATH_ABILITIES);
  const maestriaBoxes = caminhos.map(c=>{
    const spent = maestriaSpentFor(c);
    return `<div class="budget-box"><div class="lbl">${c}</div><div class="num">${spent} gastos</div></div>`;
  }).join("");

  document.getElementById("panel-habilidades").innerHTML = `
    <h2 class="section-title">Habilidades, Traços e Manobras</h2>
    <div class="budget">
      <div class="budget-box"><div class="lbl">Maestria geral inicial</div><div class="num">5 + <input type="number" id="maestriaBonus" value="${state.recursos.maestriaGeralBonus}" style="width:34px;background:none;border:none;color:inherit;font-family:inherit;padding:0;"></div></div>
      ${maestriaBoxes}
    </div>
    <div class="subtabs">
      <button data-sub="habilidades" class="${habilidadesSubtab==='habilidades'?'active':''}">Habilidades</button>
      <button data-sub="tracos" class="${habilidadesSubtab==='tracos'?'active':''}">Traços de Origem (resumo)</button>
      <button data-sub="manobras" class="${habilidadesSubtab==='manobras'?'active':''}">Manobras</button>
      <button data-sub="usos" class="${habilidadesSubtab==='usos'?'active':''}">Usos por Descanso</button>
    </div>
    <div id="subContent"></div>
  `;
  document.getElementById("maestriaBonus").addEventListener("change", e=>{state.recursos.maestriaGeralBonus=Number(e.target.value);});
  document.querySelectorAll('.subtabs button').forEach(b=>b.addEventListener("click", e=>{
    habilidadesSubtab = e.target.dataset.sub; renderHabilidades();
  }));
  renderHabilidadesSub();
}

function renderHabilidadesSub(){
  const wrap = document.getElementById("subContent");
  if(habilidadesSubtab==="habilidades"){
    wrap.innerHTML = renderHabilidadesList();
    bindHabilidadesList();
  } else if(habilidadesSubtab==="tracos"){
    wrap.innerHTML = renderOriginTraitsPicker();
    bindOriginTraitsPicker();
  } else if(habilidadesSubtab==="manobras"){
    wrap.innerHTML = renderManobrasList();
    bindManobrasList();
  } else {
    wrap.innerHTML = renderUsosList();
    bindUsosList();
  }
}

function renderUsosList(){
  const rows = state.recursosUso.map((u,i)=>`
    <div class="skill-row" style="padding:6px 0;">
      <span class="sk-name" style="flex:1;">${u.nome}</span>
      <button class="btn small" data-uso-dec="${i}" style="min-height:26px;padding:2px 9px;">–</button>
      <span class="sk-bonus" style="width:52px;text-align:center;">${u.atual} / ${u.max}</span>
      <button class="btn small" data-uso-inc="${i}" style="min-height:26px;padding:2px 9px;">+</button>
      <span class="sk-del" data-uso-del="${i}">✕</span>
    </div>`).join("");
  return `<p class="hint">Marque usos de habilidades limitadas por descanso — Aparadas do Duelista, Surto de Ação, Golpe da Sorte, etc. Reinicie manualmente ao descansar.</p>
    ${rows || '<p class="empty-note">Nenhum recurso rastreado ainda.</p>'}
    <details class="add-form"><summary>+ Adicionar recurso</summary>
      <div class="fields" style="grid-template-columns:1fr auto auto;">
        <div><label class="field-label">Nome</label><input type="text" id="newUsoNome" placeholder="ex: Aparadas garantidas"></div>
        <div><label class="field-label">Máximo</label><input type="number" id="newUsoMax" value="1" style="width:60px;"></div>
        <button class="btn accent" id="btnAddUso">Adicionar</button>
      </div>
    </details>`;
}
function bindUsosList(){
  document.querySelectorAll('[data-uso-inc]').forEach(b=>b.addEventListener("click", e=>{
    const u = state.recursosUso[Number(e.target.dataset.usoInc)];
    if(u.atual < u.max) u.atual++;
    renderHabilidadesSub();
  }));
  document.querySelectorAll('[data-uso-dec]').forEach(b=>b.addEventListener("click", e=>{
    const u = state.recursosUso[Number(e.target.dataset.usoDec)];
    if(u.atual > 0) u.atual--;
    renderHabilidadesSub();
  }));
  document.querySelectorAll('[data-uso-del]').forEach(b=>b.addEventListener("click", e=>{
    state.recursosUso.splice(Number(e.target.dataset.usoDel),1);
    renderHabilidadesSub();
  }));
  const btn = document.getElementById("btnAddUso");
  if(btn) btn.addEventListener("click", ()=>{
    const nome = document.getElementById("newUsoNome").value.trim();
    if(!nome) return;
    const max = Number(document.getElementById("newUsoMax").value)||1;
    state.recursosUso.push({nome, max, atual:max});
    renderHabilidadesSub();
  });
}

function renderHabilidadesList(){
  const items = state.habilidades.map((h,i)=>({
    title: h.nome + (h.custom?' 🛠':''),
    tag: `${h.caminho} · ${h.tipo} · ${h.custo}pt`,
    body: h.efeito || "<em>Sem descrição.</em>",
    delAttr: `data-hab-del="${i}"`,
  }));
  let html = accordionHtml(items, "Nenhuma habilidade adicionada ainda.");

  const caminhos = Object.keys(PATH_ABILITIES);
  html += `<details class="add-form"><summary>+ Adicionar habilidade (da lista ou customizada)</summary>
    <div class="fields wide"><div><label class="field-label">Caminho</label><select id="habCaminho">${optionsHtml(caminhos)}</select></div></div>
    <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Habilidade pré-definida</label><select id="habPreset"></select></div></div>
    <div class="fields" style="margin-top:8px;">
      <div><label class="field-label">Nome (se customizada)</label><input type="text" id="habCustomName"></div>
      <div><label class="field-label">Custo</label><input type="number" id="habCustomCost" value="1"></div>
      <div><label class="field-label">Efeito</label><input type="text" id="habCustomEffect"></div>
      <button class="btn accent" id="btnAddHab">Adicionar</button>
    </div>
  </details>`;
  return html;
}
function bindHabilidadesList(){
  const camSel = document.getElementById("habCaminho");
  const presetSel = document.getElementById("habPreset");
  function fillPresets(){
    const list = PATH_ABILITIES[camSel.value]||[];
    presetSel.innerHTML = `<option value="">— nenhuma (usar customizada abaixo) —</option>` +
      list.map((h,idx)=>`<option value="${idx}">${h[0]} [${h[2]}] (${h[1]})</option>`).join("");
  }
  if(camSel){ fillPresets(); camSel.addEventListener("change", fillPresets); }
  document.querySelectorAll('[data-hab-del]').forEach(b=>b.addEventListener("click", e=>{
    state.habilidades.splice(Number(e.target.dataset.habDel),1); renderHabilidadesSub(); renderHabilidades();
  }));
  const btn = document.getElementById("btnAddHab");
  if(btn) btn.addEventListener("click", ()=>{
    const idx = presetSel.value;
    if(idx!==""){
      const h = PATH_ABILITIES[camSel.value][Number(idx)];
      state.habilidades.push({nome:h[0], custo:h[1], tipo:h[2], efeito:h[3], caminho:camSel.value, custom:false});
    } else {
      const nome = document.getElementById("habCustomName").value.trim();
      if(!nome) return;
      state.habilidades.push({nome, custo:Number(document.getElementById("habCustomCost").value)||0,
        tipo:"Custom", efeito:document.getElementById("habCustomEffect").value, caminho:camSel.value, custom:true});
    }
    renderHabilidades();
  });
  bindAccordion(document);
}

function renderManobrasList(){
  const items = state.manobrasConhecidas.map((m,i)=>({
    title: m.nome + (m.custom?' 🛠':''),
    tag: m.custom ? "custom" : "manobra",
    tagMuted: true,
    body: m.efeito || "<em>Sem descrição.</em>",
    delAttr: `data-man-del="${i}"`,
  }));
  let html = accordionHtml(items, "Nenhuma manobra conhecida ainda.");

  const groupOptions = ["Gerais", ...Object.keys(WEAPON_MANEUVERS)];
  html += `<details class="add-form"><summary>+ Adicionar manobra (da lista ou customizada)</summary>
    <div class="fields wide"><div><label class="field-label">Grupo</label><select id="manGroup">${optionsHtml(groupOptions)}</select></div></div>
    <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Manobra pré-definida</label><select id="manPreset"></select></div></div>
    <div class="fields" style="margin-top:8px;">
      <div><label class="field-label">Nome (se customizada)</label><input type="text" id="manCustomName"></div>
      <div style="grid-column:span 2;"><label class="field-label">Efeito</label><input type="text" id="manCustomEffect"></div>
      <button class="btn accent" id="btnAddMan">Adicionar</button>
    </div>
  </details>`;
  return html;
}
function bindManobrasList(){
  const groupSel = document.getElementById("manGroup");
  const presetSel = document.getElementById("manPreset");
  function fillPresets(){
    const list = groupSel.value==="Gerais" ? GENERAL_MANEUVERS : WEAPON_MANEUVERS[groupSel.value];
    presetSel.innerHTML = `<option value="">— nenhuma (usar customizada abaixo) —</option>` +
      list.map((m,idx)=>`<option value="${idx}">${m[0]}</option>`).join("");
  }
  if(groupSel){ fillPresets(); groupSel.addEventListener("change", fillPresets); }
  document.querySelectorAll('[data-man-del]').forEach(b=>b.addEventListener("click", e=>{
    state.manobrasConhecidas.splice(Number(e.target.dataset.manDel),1); renderHabilidadesSub();
  }));
  const btn = document.getElementById("btnAddMan");
  if(btn) btn.addEventListener("click", ()=>{
    const idx = presetSel.value;
    if(idx!==""){
      const list = groupSel.value==="Gerais" ? GENERAL_MANEUVERS : WEAPON_MANEUVERS[groupSel.value];
      const m = list[Number(idx)];
      state.manobrasConhecidas.push({nome:m[0], efeito:m[1], custom:false});
    } else {
      const nome = document.getElementById("manCustomName").value.trim();
      if(!nome) return;
      state.manobrasConhecidas.push({nome, efeito:document.getElementById("manCustomEffect").value, custom:true});
    }
    renderHabilidadesSub();
  });
  bindAccordion(document);
}

// ===================== PÁGINA: CONJURAÇÃO =====================
function renderConjuracao(){
  const d = derived();
  const tipos = ["Feiticeiro","Arcanista","Bruxo","Devoto (Milagres)","Devoto (Juramento)"];
  const tiposHtml = tipos.map(t=>`<label style="margin-right:14px;font-size:.82rem;">
    <input type="checkbox" data-conj-tipo="${t}" ${state.conjuracao.tipos.includes(t)?'checked':''}> ${t}</label>`).join("");

  const feiticosItems = state.conjuracao.feiticos.map((f,i)=>({
    title: f.nome, tag: `Nv.${f.nivel} · ${f.custoMana} mana`,
    body: f.descricao || "<em>Sem descrição.</em>", delAttr: `data-feitico-del="${i}"`,
  }));
  const milagresItems = state.conjuracao.milagres.map((m,i)=>({
    title: m.nome, tag: m.dominio,
    body: m.descricao || "<em>Sem descrição.</em>", delAttr: `data-milagre-del="${i}"`,
  }));
  const boonsItems = state.conjuracao.boons.map((b,i)=>({
    title: b.nome, tag: b.tipo, tagMuted:true,
    body: b.descricao || "<em>Sem descrição.</em>", delAttr: `data-boon-del="${i}"`,
  }));

  const verbosHtml = ARCANE_VERBS.map(v=>`<label style="margin-right:12px;font-size:.82rem;">
    <input type="checkbox" data-verbo="${v}" ${state.conjuracao.verbosConhecidos.includes(v)?'checked':''}> ${v}</label>`).join("");

  const dMagHtml = DOMAINS_MAGIC.map(dm=>`<label style="margin-right:12px;font-size:.82rem;">
    <input type="checkbox" data-domagic="${dm}" ${state.conjuracao.dominiosMagicos.includes(dm)?'checked':''}> ${dm}</label>`).join("");
  const dDivHtml = DOMAINS_DIVINE.map(dd=>`<label style="margin-right:12px;font-size:.82rem;">
    <input type="checkbox" data-dodivine="${dd}" ${state.conjuracao.dominiosDivinos.includes(dd)?'checked':''}> ${dd}</label>`).join("");

  document.getElementById("panel-conjuracao").innerHTML = `
    <h2 class="section-title">Conjuração</h2>
    <div class="card">
      <label class="field-label">Tipo de conjurador (pode combinar)</label>
      <div style="margin-bottom:10px;">${tiposHtml}</div>
      <div class="grid two">
        <div><label class="field-label">Domínios Mágicos (Feiticeiro/Arcanista/Bruxo)</label><div>${dMagHtml}</div></div>
        <div><label class="field-label">Domínios Divinos (Devoção)</label><div>${dDivHtml}</div></div>
      </div>
    </div>

    <h3 class="sub-title">Verbos Conhecidos (Arcanista)</h3>
    <div class="card">${verbosHtml}
      <p class="hint" style="margin-top:8px;">Slots por nível de liberação: Nv0=1, Nv1=2, Nv2=3, Nv3=4, Nv4=5, Nv5=6. Cada verbo usa 1 slot. Custo de mana = nível de liberação.</p>
    </div>

    <h3 class="sub-title">Feitiços Conhecidos</h3>
    ${accordionHtml(feiticosItems, "Nenhum feitiço ainda.")}
    <details class="add-form"><summary>+ Adicionar feitiço</summary>
      <div class="fields">
        <div><label class="field-label">Nome</label><input type="text" id="newFeiticoNome"></div>
        <div><label class="field-label">Nível</label><input type="number" id="newFeiticoNivel" value="0" min="0" max="5"></div>
        <div><label class="field-label">Custo Mana</label><input type="number" id="newFeiticoMana" value="0"></div>
        <button class="btn accent" id="btnAddFeitico">Adicionar</button>
      </div>
      <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Descrição (elemento, verbos usados, efeito)</label><input type="text" id="newFeiticoDesc"></div></div>
    </details>

    <h3 class="sub-title">Milagres (Devoção)</h3>
    ${accordionHtml(milagresItems, "Nenhum milagre ainda.")}
    <details class="add-form"><summary>+ Adicionar milagre</summary>
      <div class="fields">
        <div><label class="field-label">Nome</label><input type="text" id="newMilagreNome"></div>
        <div><label class="field-label">Domínio</label><select id="newMilagreDominio">${optionsHtml(DOMAINS_DIVINE)}</select></div>
        <div></div>
        <button class="btn accent" id="btnAddMilagre">Adicionar</button>
      </div>
      <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Descrição</label><input type="text" id="newMilagreDesc"></div></div>
    </details>

    <h3 class="sub-title">Boons (Bruxo)</h3>
    ${accordionHtml(boonsItems, "Nenhum boon ainda.")}
    <details class="add-form"><summary>+ Adicionar boon</summary>
      <div class="fields">
        <div><label class="field-label">Nome</label><input type="text" id="newBoonNome"></div>
        <div><label class="field-label">Tipo</label><select id="newBoonTipo"><option>Feitiçaria</option><option>Criação</option><option>Utilitário</option></select></div>
        <div></div>
        <button class="btn accent" id="btnAddBoon">Adicionar</button>
      </div>
      <div class="fields wide" style="margin-top:8px;"><div><label class="field-label">Descrição</label><input type="text" id="newBoonDesc"></div></div>
    </details>
  `;
  bindAccordion(document);

  document.querySelectorAll('[data-conj-tipo]').forEach(cb=>cb.addEventListener("change", e=>{
    const t = e.target.dataset.conjTipo;
    if(e.target.checked) state.conjuracao.tipos.push(t);
    else state.conjuracao.tipos = state.conjuracao.tipos.filter(x=>x!==t);
  }));
  document.querySelectorAll('[data-verbo]').forEach(cb=>cb.addEventListener("change", e=>{
    const v = e.target.dataset.verbo;
    if(e.target.checked){ if(!state.conjuracao.verbosConhecidos.includes(v)) state.conjuracao.verbosConhecidos.push(v); }
    else state.conjuracao.verbosConhecidos = state.conjuracao.verbosConhecidos.filter(x=>x!==v);
  }));
  document.querySelectorAll('[data-domagic]').forEach(cb=>cb.addEventListener("change", e=>{
    const v = e.target.dataset.domagic;
    if(e.target.checked) state.conjuracao.dominiosMagicos.push(v);
    else state.conjuracao.dominiosMagicos = state.conjuracao.dominiosMagicos.filter(x=>x!==v);
  }));
  document.querySelectorAll('[data-dodivine]').forEach(cb=>cb.addEventListener("change", e=>{
    const v = e.target.dataset.dodivine;
    if(e.target.checked) state.conjuracao.dominiosDivinos.push(v);
    else state.conjuracao.dominiosDivinos = state.conjuracao.dominiosDivinos.filter(x=>x!==v);
  }));

  document.getElementById("btnAddFeitico").addEventListener("click", ()=>{
    const nome = document.getElementById("newFeiticoNome").value.trim();
    if(!nome) return;
    state.conjuracao.feiticos.push({nome, nivel:Number(document.getElementById("newFeiticoNivel").value)||0,
      custoMana:Number(document.getElementById("newFeiticoMana").value)||0, descricao:document.getElementById("newFeiticoDesc").value});
    renderConjuracao();
  });
  document.querySelectorAll('[data-feitico-del]').forEach(b=>b.addEventListener("click", e=>{
    state.conjuracao.feiticos.splice(Number(e.target.dataset.feiticoDel),1); renderConjuracao();
  }));

  document.getElementById("btnAddMilagre").addEventListener("click", ()=>{
    const nome = document.getElementById("newMilagreNome").value.trim();
    if(!nome) return;
    state.conjuracao.milagres.push({nome, dominio:document.getElementById("newMilagreDominio").value, descricao:document.getElementById("newMilagreDesc").value});
    renderConjuracao();
  });
  document.querySelectorAll('[data-milagre-del]').forEach(b=>b.addEventListener("click", e=>{
    state.conjuracao.milagres.splice(Number(e.target.dataset.milagreDel),1); renderConjuracao();
  }));

  document.getElementById("btnAddBoon").addEventListener("click", ()=>{
    const nome = document.getElementById("newBoonNome").value.trim();
    if(!nome) return;
    state.conjuracao.boons.push({nome, tipo:document.getElementById("newBoonTipo").value, descricao:document.getElementById("newBoonDesc").value});
    renderConjuracao();
  });
  document.querySelectorAll('[data-boon-del]').forEach(b=>b.addEventListener("click", e=>{
    state.conjuracao.boons.splice(Number(e.target.dataset.boonDel),1); renderConjuracao();
  }));
}

// ===================== PÁGINA: BIO =====================
function renderBio(){
  document.getElementById("panel-bio").innerHTML = `
    <h2 class="section-title">Bio &amp; Anotações</h2>
    <div class="two-col">
      <div>
        <label class="field-label">História</label>
        <textarea id="bioHistoria" style="min-height:160px;">${state.bio.historia}</textarea>
      </div>
      <div>
        <label class="field-label">Personalidade</label>
        <textarea id="bioPersonalidade" style="min-height:160px;">${state.bio.personalidade}</textarea>
      </div>
    </div>
    <div class="two-col" style="margin-top:16px;">
      <div>
        <label class="field-label">Ligações (aliados, rivais, mentores...)</label>
        <textarea id="bioLigacoes" style="min-height:140px;">${state.bio.ligacoes}</textarea>
      </div>
      <div>
        <label class="field-label">Anotações Livres</label>
        <textarea id="bioNotas" style="min-height:140px;">${state.bio.notas}</textarea>
      </div>
    </div>

    <h3 class="sub-title">Referência Rápida — Condições</h3>
    <table class="list-table">
      <thead><tr><th>Condição</th><th>Efeito</th></tr></thead>
      <tbody>${CONDITIONS.map(c=>`<tr><td>${c[0]}</td><td class="trait-desc">${c[1]}</td></tr>`).join("")}</tbody>
    </table>
  `;
  document.getElementById("bioHistoria").addEventListener("input", e=>state.bio.historia=e.target.value);
  document.getElementById("bioPersonalidade").addEventListener("input", e=>state.bio.personalidade=e.target.value);
  document.getElementById("bioLigacoes").addEventListener("input", e=>state.bio.ligacoes=e.target.value);
  document.getElementById("bioNotas").addEventListener("input", e=>state.bio.notas=e.target.value);
}

// ===================== RENDER MASTER =====================
function render(){
  renderVitals();
  if(activeTab==="geral") renderGeral();
  if(activeTab==="inventario") renderInventario();
  if(activeTab==="habilidades") renderHabilidades();
  if(activeTab==="conjuracao") renderConjuracao();
  if(activeTab==="bio") renderBio();
  updateSubline();
}

// ===================== TABS (sidebar + bottom nav mobile) =====================
function selectTab(tab){
  activeTab = tab;
  document.querySelectorAll('#tabs button, #bottomnav button').forEach(b=>{
    b.classList.toggle("active", b.dataset.tab===tab);
  });
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove("active"));
  document.getElementById("panel-"+activeTab).classList.add("active");
  document.getElementById("content").scrollTop = 0;
  closeDrawerFn();
  render();
}
document.querySelectorAll('#tabs button, #bottomnav button').forEach(btn=>{
  btn.addEventListener("click", ()=> selectTab(btn.dataset.tab));
});

// ===================== GAVETA MOBILE (hamburger) =====================
function openDrawerFn(){
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("drawerBackdrop").classList.add("open");
}
function closeDrawerFn(){
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("drawerBackdrop").classList.remove("open");
}
document.getElementById("hamburger").addEventListener("click", openDrawerFn);
document.getElementById("closeDrawer").addEventListener("click", closeDrawerFn);
document.getElementById("drawerBackdrop").addEventListener("click", closeDrawerFn);

document.getElementById("charName").addEventListener("input", e=>{ state.meta.nome = e.target.value; });

// ===================== SALVAR / CARREGAR =====================
document.getElementById("btnSave").addEventListener("click", ()=>{
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = (state.meta.nome || "ficha").replace(/[^a-z0-9\-_]+/gi,"_");
  a.href = url; a.download = `ficha_${safeName}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

document.getElementById("btnLoad").addEventListener("click", ()=>{
  document.getElementById("fileload").click();
});
document.getElementById("fileload").addEventListener("change", e=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ev=>{
    try{
      const loaded = JSON.parse(ev.target.result);
      state = Object.assign(freshState(), loaded);
      document.getElementById("charName").value = state.meta.nome || "";
      render();
    }catch(err){
      alert("Não foi possível ler esse arquivo. Verifique se é um .json exportado desta ficha.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("btnReset").addEventListener("click", ()=>{
  if(confirm("Isso apaga tudo na ficha atual (sem desfazer). Deseja continuar? Considere baixar a ficha antes.")){
    state = freshState();
    document.getElementById("charName").value = "";
    render();
  }
});

// ===================== INIT =====================
render();
