// ELIZUR SANZ STUDIO
// Conexión pública del navegador con Supabase.
// La Publishable Key está diseñada para uso público; la seguridad de los datos
// debe mantenerse mediante RLS y políticas correctamente configuradas.

const SUPABASE_URL = "https://mvgofkbcjxdmrrnnglwb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6UOESIAsZ7U8c3xf29KcFA_yrK02Aq2";

const footer = document.querySelector("footer");

if (footer) {
  footer.innerHTML =
    `© ${new Date().getFullYear()} ELIZUR SANZ STUDIO. Todos los derechos reservados.`;
}

// Inicializar Supabase cuando la librería CDN esté disponible.
if (window.supabase && window.supabase.createClient) {
  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  // Disponible para los siguientes módulos de reservas y administración.
  window.elizurSupabase = supabaseClient;

  // Comprobación inicial de acceso a la tabla de servicios.
  supabaseClient
    .from("services")
    .select("id")
    .limit(1)
    .then(({ data, error }) => {
      if (error) {
        console.error("Supabase respondió, pero no se pudo consultar services:", error.message);
        return;
      }
      console.info("Conexión con Supabase establecida. Consulta de services correcta.");
    });
} else {
  console.error("No se pudo cargar la librería de Supabase.");
}

// Desplazamiento suave en los enlaces internos.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));

    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});
