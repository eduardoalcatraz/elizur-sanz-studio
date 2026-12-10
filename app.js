// ELIZUR SANZ STUDIO
// Conexión del sitio con Supabase.

const SUPABASE_URL = "https://mvgofkbcjxdmrrnnglwb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6UOESIAsZ7U8c3xf29KcFA_yrK02Aq2";

const footer = document.querySelector("footer");
const connectionStatus = document.querySelector("#connection-status");

if (footer) {
  footer.innerHTML = `© ${new Date().getFullYear()} ELIZUR SANZ STUDIO. Todos los derechos reservados.`;
}

function showConnectionStatus(message, state) {
  if (!connectionStatus) return;
  connectionStatus.textContent = message;
  connectionStatus.className = `connection-status ${state}`;
}

if (window.supabase && window.supabase.createClient) {
  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  window.elizurSupabase = supabaseClient;

  supabaseClient
    .from("services")
    .select("id")
    .limit(1)
    .then(({ error }) => {
      if (error) {
        console.error("Error al consultar services:", error.message);
        showConnectionStatus(
          "No se pudo consultar el catálogo: " + error.message,
          "connection-error"
        );
        return;
      }

      showConnectionStatus(
        "Conexión correcta con Supabase. El sistema está respondiendo.",
        "connection-success"
      );
    })
    .catch((error) => {
      console.error("Error de conexión con Supabase:", error);
      showConnectionStatus(
        "No fue posible conectar con Supabase. Revisa tu conexión a internet.",
        "connection-error"
      );
    });
} else {
  showConnectionStatus(
    "No se pudo cargar el módulo de conexión. Actualiza la página e inténtalo de nuevo.",
    "connection-error"
  );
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
