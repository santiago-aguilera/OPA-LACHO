/* Conexión con Supabase. Si deja esto vacío, la página usa el servidor local de Python (server.py).
   La "anon key" es pública por diseño: la seguridad la dan las reglas de la base (supabase/schema.sql). */
window.OL_CONFIG = {
  supabaseUrl: "https://qsuxuscxpsxebgjoldeb.supabase.co",   // ej: https://abcdxyz.supabase.co
  supabaseKey: "sb_publishable_0_2ioc3UpDmV4lnEIdxgEw_N4zGU40A"    // clave "anon public" (Project Settings → API)
};
