// ===================== CONFIGURAÇÃO DO SUPABASE =====================
// Preencha com os dados do SEU projeto Supabase (Project Settings > API).
// A "anon key" é pública e segura de expor no front-end — a segurança real
// vem das políticas de Row Level Security (RLS) configuradas no banco.

const SUPABASE_URL = "https://gsytfuudsmsitqsifuuf.supabase.co/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdzeXRmdXVkc21zaXRxc2lmdXVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwMTMyMzYsImV4cCI6MjEwMjU4OTIzNn0.tSXhvHulp55BTeAt_1b3kWVMVYV_gmii4DWdM2vMrNw";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Limite de fichas por conta (mantenha igual ao configurado no banco — ver supabase-schema.sql)
const LIMITE_FICHAS_POR_CONTA = 10;

// ---------- Helpers de autenticação reutilizados pelas páginas ----------
async function getSessionOrRedirect(){
  const { data: { session } } = await supabaseClient.auth.getSession();
  if(!session){
    window.location.href = "index.html";
    return null;
  }
  return session;
}

function logout(){
  supabaseClient.auth.signOut().then(()=>{ window.location.href = "index.html"; });
}
