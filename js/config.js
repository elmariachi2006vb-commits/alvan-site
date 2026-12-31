
// Alvan Pinturas - conexão com o Supabase
// Use somente a chave PUBLISHABLE. Nunca coloque aqui a secret ou service_role.

const SUPABASE_URL = "https://mtjqtflgtguytcazitrd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Y3evUcc3rjdlHFQbn4fdfQ_ju4Hm_7V";

// O login só fica salvo no painel /admin.
// No site público, o formulário sempre envia como visitante.
const AREA_ADMIN = /\/admin(?:\/|$)/.test(window.location.pathname);

// Cliente usado por js/site.js e admin/admin.js
window.clienteSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: AREA_ADMIN,
      autoRefreshToken: AREA_ADMIN,
      detectSessionInUrl: AREA_ADMIN
    }
  }
);
