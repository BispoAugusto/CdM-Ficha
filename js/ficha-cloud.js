// ===================== INTEGRAÇÃO FICHA <-> SUPABASE =====================
(async function initFichaCloud(){
  const session = await getSessionOrRedirect();
  if(!session) return;
  const userId = session.user.id;

  const params = new URLSearchParams(window.location.search);
  const charId = params.get("id");       // ficha existente
  const roomId = params.get("room");     // opcional: ficha nova vinculada a uma sala

  const statusEl = document.getElementById("cloudStatus");
  const roomInfoEl = document.getElementById("cloudRoomInfo");
  function setStatus(text, kind){
    statusEl.textContent = text;
    statusEl.className = kind || "";
  }

  let currentCharId = charId || null;

  // ---------- Carregar ficha existente ----------
  if(charId){
    setStatus("Carregando...", "");
    const { data, error } = await supabaseClient.from("characters").select("*").eq("id", charId).single();
    if(error || !data){
      setStatus("Não foi possível carregar essa ficha.", "error");
    } else {
      state = Object.assign(freshState(), data.dados || {});
      document.getElementById("charName").value = state.meta.nome || "";
      render();
      setStatus("Carregado da nuvem.", "saved");
      if(data.room_id){
        const { data: room } = await supabaseClient.from("rooms").select("nome").eq("id", data.room_id).single();
        if(room) roomInfoEl.textContent = `· Sala: ${room.nome}`;
      }
    }
  } else if(roomId){
    const { data: room } = await supabaseClient.from("rooms").select("nome").eq("id", roomId).single();
    if(room) roomInfoEl.textContent = `· Nova ficha para a sala: ${room.nome}`;
  }

  // ---------- Salvar na nuvem ----------
  document.getElementById("btnCloudSave").addEventListener("click", async ()=>{
    setStatus("Salvando...", "");
    try{
      if(currentCharId){
        const { error } = await supabaseClient.from("characters")
          .update({ nome: state.meta.nome || "Personagem sem nome", dados: state })
          .eq("id", currentCharId);
        if(error) throw error;
      } else {
        // checagem amigável do limite antes de tentar inserir (o banco também garante isso via RLS)
        const { count } = await supabaseClient.from("characters")
          .select("id", { count: "exact", head: true }).eq("owner_id", userId);
        if(count !== null && count >= LIMITE_FICHAS_POR_CONTA){
          setStatus(`Limite de ${LIMITE_FICHAS_POR_CONTA} fichas atingido.`, "error");
          return;
        }
        const { data, error } = await supabaseClient.from("characters")
          .insert({ owner_id: userId, room_id: roomId || null, nome: state.meta.nome || "Personagem sem nome", dados: state })
          .select().single();
        if(error) throw error;
        currentCharId = data.id;
        const url = new URL(window.location.href);
        url.searchParams.set("id", currentCharId);
        window.history.replaceState({}, "", url);
      }
      setStatus("Salvo na nuvem ✓", "saved");
    } catch(err){
      console.error(err);
      setStatus("Erro ao salvar: " + (err.message || "tente novamente"), "error");
    }
  });
})();
