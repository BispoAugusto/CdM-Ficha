// ===================== SALA =====================
let currentUser = null;
let roomId = null;
let myRole = null;

async function initSala(){
  const session = await getSessionOrRedirect();
  if(!session) return;
  currentUser = session.user;
  document.getElementById("userEmail").textContent = currentUser.email;

  const params = new URLSearchParams(window.location.search);
  roomId = params.get("id");
  if(!roomId){ window.location.href = "dashboard.html"; return; }

  const { data: room, error } = await supabaseClient.from("rooms").select("*").eq("id", roomId).single();
  if(error || !room){
    document.getElementById("roomName").textContent = "Sala não encontrada";
    return;
  }
  document.getElementById("roomName").textContent = room.nome;
  document.getElementById("roomCode").textContent = room.codigo;

  await loadMembers();
  await loadRoomFichas();
}

async function loadMembers(){
  const { data, error } = await supabaseClient
    .from("room_members")
    .select("user_id, papel")
    .eq("room_id", roomId);

  const wrap = document.getElementById("membersList");
  if(error){ wrap.innerHTML = `<p class="empty-note">Erro ao carregar membros.</p>`; return; }

  const mine = (data||[]).find(m=>m.user_id===currentUser.id);
  myRole = mine ? mine.papel : null;

  if(myRole === "mestre") document.getElementById("dangerZone").style.display = "block";
  document.getElementById("roleNote").textContent = myRole === "mestre"
    ? "— como mestre, você vê todas as fichas dos jogadores"
    : "— você só vê suas próprias fichas nesta sala";

  wrap.innerHTML = (data||[]).map(m=>`
    <div class="member-row">
      <span>${m.user_id === currentUser.id ? "Você" : m.user_id.slice(0,8)+"…"}</span>
      <span class="role-badge ${m.papel}">${m.papel}</span>
    </div>`).join("") || `<p class="empty-note">Nenhum membro encontrado.</p>`;
}

async function loadRoomFichas(){
  // Graças ao RLS: mestre vê todas as fichas da sala, jogador só as próprias — mesma query serve para os dois papéis.
  const { data, error } = await supabaseClient
    .from("characters")
    .select("id, nome, owner_id, updated_at")
    .eq("room_id", roomId)
    .order("updated_at", { ascending:false });

  const grid = document.getElementById("roomFichasGrid");
  if(error){ grid.innerHTML = `<p class="empty-note">Erro ao carregar fichas: ${error.message}</p>`; return; }

  let html = (data||[]).map(f=>`
    <div class="entity-card" data-open-ficha="${f.id}">
      ${f.owner_id !== currentUser.id ? `<span class="ec-badge">jogador</span>` : ""}
      <div class="ec-title">${f.nome || "Personagem sem nome"}</div>
      <div class="ec-meta">${f.updated_at ? new Date(f.updated_at).toLocaleDateString("pt-BR") : ""}</div>
    </div>`).join("");
  html += `<div class="entity-card add-new" id="btnNewRoomFicha">+ Nova ficha aqui</div>`;
  grid.innerHTML = html;

  grid.querySelectorAll('[data-open-ficha]').forEach(c=>{
    c.addEventListener("click", ()=>{ window.location.href = `ficha.html?id=${c.dataset.openFicha}`; });
  });
  document.getElementById("btnNewRoomFicha").addEventListener("click", ()=>{
    window.location.href = `ficha.html?room=${roomId}`;
  });
}

document.getElementById("btnLogout").addEventListener("click", logout);
document.getElementById("btnDeleteRoom").addEventListener("click", async ()=>{
  if(!confirm("Excluir esta sala? Os membros perderão acesso a ela (as fichas continuam existindo, só deixam de estar vinculadas).")) return;
  const { error } = await supabaseClient.from("rooms").delete().eq("id", roomId);
  if(error){ alert("Erro ao excluir: " + error.message); return; }
  window.location.href = "dashboard.html";
});

initSala();
