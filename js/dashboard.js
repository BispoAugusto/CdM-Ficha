// ===================== DASHBOARD =====================
let currentUser = null;

function gerarCodigoSala(){
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem caracteres ambíguos (0/O, 1/I)
  let code = "";
  for(let i=0;i<6;i++) code += chars[Math.floor(Math.random()*chars.length)];
  return code;
}

async function initDashboard(){
  const session = await getSessionOrRedirect();
  if(!session) return;
  currentUser = session.user;
  document.getElementById("userEmail").textContent = currentUser.email;

  await loadRooms();
  await loadFichas();
}

async function loadRooms(){
  const grid = document.getElementById("roomsGrid");
  grid.innerHTML = `<div class="entity-card"><span class="loading-spin"></span></div>`;

  const { data, error } = await supabaseClient
    .from("room_members")
    .select("papel, rooms(id, nome, codigo)")
    .eq("user_id", currentUser.id);

  if(error){ grid.innerHTML = `<p class="empty-note">Erro ao carregar salas: ${error.message}</p>`; return; }

  let html = "";
  (data||[]).forEach(row=>{
    if(!row.rooms) return;
    html += `<div class="entity-card" data-open-room="${row.rooms.id}">
      <span class="ec-badge role-badge ${row.papel}">${row.papel}</span>
      <div class="ec-title">${row.rooms.nome}</div>
      <div class="ec-meta">Código: ${row.rooms.codigo}</div>
    </div>`;
  });
  html += `<div class="entity-card add-new" id="btnOpenCreateRoom" title="Criar sala">+</div>`;
  html += `<div class="entity-card add-new" id="btnOpenJoinRoom" title="Entrar em sala" style="font-size:1rem;">🔑 Entrar</div>`;
  grid.innerHTML = html;

  grid.querySelectorAll('[data-open-room]').forEach(c=>{
    c.addEventListener("click", ()=>{ window.location.href = `sala.html?id=${c.dataset.openRoom}`; });
  });
  document.getElementById("btnOpenCreateRoom").addEventListener("click", ()=> toggleModal("modalCreateRoom", true));
  document.getElementById("btnOpenJoinRoom").addEventListener("click", ()=> toggleModal("modalJoinRoom", true));
}

async function loadFichas(){
  const grid = document.getElementById("fichasGrid");
  grid.innerHTML = `<div class="entity-card"><span class="loading-spin"></span></div>`;

  const { data, error } = await supabaseClient
    .from("characters")
    .select("id, nome, room_id, updated_at, rooms(nome)")
    .eq("owner_id", currentUser.id)
    .order("updated_at", { ascending: false });

  if(error){ grid.innerHTML = `<p class="empty-note">Erro ao carregar fichas: ${error.message}</p>`; return; }

  const total = (data||[]).length;
  document.getElementById("fichaCount").textContent = `(${total}/${LIMITE_FICHAS_POR_CONTA})`;

  let html = "";
  (data||[]).forEach(f=>{
    const dt = f.updated_at ? new Date(f.updated_at).toLocaleDateString("pt-BR") : "";
    html += `<div class="entity-card" data-open-ficha="${f.id}">
      <button class="ec-badge" data-del-ficha="${f.id}" title="Excluir" style="background:none;border:1px solid var(--rule);color:var(--ink-faint);cursor:pointer;">✕</button>
      <div class="ec-title">${f.nome || "Personagem sem nome"}</div>
      <div class="ec-meta">${f.rooms ? "Sala: "+f.rooms.nome : "Sem sala"} ${dt ? "· "+dt : ""}</div>
    </div>`;
  });
  if(total < LIMITE_FICHAS_POR_CONTA){
    html += `<div class="entity-card add-new" id="btnNewFicha">+</div>`;
  } else {
    html += `<div class="entity-card add-new" style="opacity:.5;cursor:not-allowed;" title="Limite atingido">🔒</div>`;
  }
  grid.innerHTML = html;

  grid.querySelectorAll('[data-open-ficha]').forEach(c=>{
    c.addEventListener("click", (e)=>{
      if(e.target.closest('[data-del-ficha]')) return;
      window.location.href = `ficha.html?id=${c.dataset.openFicha}`;
    });
  });
  grid.querySelectorAll('[data-del-ficha]').forEach(b=>{
    b.addEventListener("click", async (e)=>{
      e.stopPropagation();
      if(!confirm("Excluir esta ficha? Essa ação não pode ser desfeita.")) return;
      const { error } = await supabaseClient.from("characters").delete().eq("id", b.dataset.delFicha);
      if(error){ alert("Erro ao excluir: " + error.message); return; }
      loadFichas();
    });
  });
  const btnNew = document.getElementById("btnNewFicha");
  if(btnNew) btnNew.addEventListener("click", ()=>{ window.location.href = "ficha.html"; });
}

function toggleModal(id, show){
  document.getElementById(id).style.display = show ? "flex" : "none";
}

document.getElementById("btnLogout").addEventListener("click", logout);

document.getElementById("btnCancelCreateRoom").addEventListener("click", ()=> toggleModal("modalCreateRoom", false));
document.getElementById("btnConfirmCreateRoom").addEventListener("click", async ()=>{
  const nome = document.getElementById("newRoomName").value.trim();
  if(!nome) return;
  const codigo = gerarCodigoSala();
  const { data, error } = await supabaseClient.from("rooms")
    .insert({ nome, codigo, criado_por: currentUser.id }).select().single();
  if(error){ alert("Erro ao criar sala: " + error.message); return; }
  const { error: memErr } = await supabaseClient.from("room_members")
    .insert({ room_id: data.id, user_id: currentUser.id, papel: "mestre" });
  if(memErr){ alert("Sala criada, mas houve um erro ao te adicionar como mestre: " + memErr.message); }
  toggleModal("modalCreateRoom", false);
  document.getElementById("newRoomName").value = "";
  loadRooms();
});

document.getElementById("btnCancelJoinRoom").addEventListener("click", ()=> toggleModal("modalJoinRoom", false));
document.getElementById("btnConfirmJoinRoom").addEventListener("click", async ()=>{
  const codigo = document.getElementById("joinRoomCode").value.trim().toUpperCase();
  if(!codigo) return;
  const { data: room, error } = await supabaseClient.from("rooms").select("id").eq("codigo", codigo).single();
  if(error || !room){ alert("Sala não encontrada. Confira o código."); return; }
  const { error: memErr } = await supabaseClient.from("room_members")
    .insert({ room_id: room.id, user_id: currentUser.id, papel: "jogador" });
  if(memErr){
    if(memErr.code === "23505") alert("Você já está nessa sala.");
    else alert("Erro ao entrar na sala: " + memErr.message);
  }
  toggleModal("modalJoinRoom", false);
  document.getElementById("joinRoomCode").value = "";
  loadRooms();
});

initDashboard();
