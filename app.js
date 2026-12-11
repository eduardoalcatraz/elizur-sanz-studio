// ELIZUR SANZ STUDIO
// Conexión del sitio y lectura del catálogo desde Supabase.

const SUPABASE_URL = "https://mvgofkbcjxdmrrnnglwb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6UOESIAsZ7U8c3xf29KcFA_yrK02Aq2";

const footer = document.querySelector("footer");
const connectionStatus = document.querySelector("#connection-status");
const catalogContainer = document.querySelector("#service-catalog");

if (footer) {
  footer.innerHTML = `© ${new Date().getFullYear()} ELIZUR SANZ STUDIO. Todos los derechos reservados.`;
}

function showConnectionStatus(message, state) {
  if (!connectionStatus) return;
  connectionStatus.textContent = message;
  connectionStatus.className = `connection-status ${state}`;
}

const moneyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0
});

function formatPrice(service) {
  const price = moneyFormatter.format(Number(service.price || 0));
  const prefix = service.price_type === "from" ? "Desde " : "";
  const unit = service.unit_label ? ` por ${service.unit_label}` : "";
  return `${prefix}${price}${unit}`;
}

function formatDuration(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "";
  const hours = Math.floor(value / 60);
  const remainder = value % 60;
  if (hours && remainder) return `${hours} h ${remainder} min`;
  if (hours) return `${hours} h`;
  return `${remainder} min`;
}

function addTextElement(parent, tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  parent.appendChild(element);
  return element;
}

function renderCatalog(services) {
  if (!catalogContainer) return;
  catalogContainer.replaceChildren();

  if (!services.length) {
    addTextElement(catalogContainer, "p", "catalog-loading", "Por el momento no hay servicios disponibles.");
    return;
  }

  const groups = new Map();
  services.forEach((service) => {
    const category = service.category || "Otros servicios";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(service);
  });

  groups.forEach((items, category) => {
    const panel = document.createElement("details");
    panel.className = "service-category";
    if (category === "Tintes" || category === "Cortes") panel.open = true;

    const summary = document.createElement("summary");
    summary.className = "service-category-summary";
    addTextElement(summary, "span", "service-category-name", category);
    addTextElement(summary, "span", "service-category-count", `${items.length} ${items.length === 1 ? "opción" : "opciones"}`);
    panel.appendChild(summary);

    const list = document.createElement("div");
    list.className = "service-list";

    items.forEach((service) => {
      const card = document.createElement("article");
      card.className = service.is_addon ? "service-item service-item-addon" : "service-item";

      const top = document.createElement("div");
      top.className = "service-item-top";
      addTextElement(top, "h3", "service-item-name", service.name || "Servicio");
      if (service.is_addon) addTextElement(top, "span", "service-addon-label", "Complemento");
      card.appendChild(top);

      const meta = document.createElement("div");
      meta.className = "service-item-meta";
      addTextElement(meta, "span", "service-item-price", formatPrice(service));
      const duration = formatDuration(service.duration_minutes);
      if (duration) addTextElement(meta, "span", "service-item-duration", duration);
      card.appendChild(meta);

      if (service.description) addTextElement(card, "p", "service-item-description", service.description);
      list.appendChild(card);
    });

    panel.appendChild(list);
    catalogContainer.appendChild(panel);
  });
}

async function loadCatalog(supabaseClient) {
  const { data, error } = await supabaseClient
    .from("services")
    .select("id,name,price,duration_minutes,active,category,description,price_type,allows_quantity,is_addon,unit_label,sort_order,parent_id,is_bookable")
    .eq("active", true)
    .eq("is_bookable", true)
    .order("category", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Error al consultar el catálogo:", error.message);
    if (catalogContainer) {
      catalogContainer.replaceChildren();
      addTextElement(catalogContainer, "p", "catalog-error", "No fue posible cargar el catálogo. Inténtalo de nuevo más tarde.");
    }
    showConnectionStatus("No se pudo consultar el catálogo: " + error.message, "connection-error");
    return;
  }

  renderCatalog(data || []);
  showConnectionStatus("Conexión correcta. El catálogo de servicios está actualizado.", "connection-success");
}

if (window.supabase && window.supabase.createClient) {
  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  window.elizurSupabase = supabaseClient;
  loadCatalog(supabaseClient).catch((error) => {
    console.error("Error inesperado al cargar el catálogo:", error);
    showConnectionStatus("No fue posible cargar el catálogo. Revisa tu conexión a internet.", "connection-error");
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
