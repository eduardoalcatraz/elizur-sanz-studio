// ELIZUR SANZ STUDIO
// Conexión del sitio y lectura del catálogo desde Supabase.

const SUPABASE_URL = "https://mvgofkbcjxdmrrnnglwb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6UOESIAsZ7U8c3xf29KcFA_yrK02Aq2";

const footer = document.querySelector("footer");
const connectionStatus = document.querySelector("#connection-status");
const catalogContainer = document.querySelector("#service-catalog");
const bookingSelection = document.querySelector("#booking-selection");
const appointmentDate = document.querySelector("#appointment-date");
const availableSlots = document.querySelector("#available-slots");
const continueBookingButton = document.querySelector("#continue-booking");
const bookingContinueMessage = document.querySelector("#booking-continue-message");
const bookingDetails = document.querySelector("#booking-details");
const selectedServices = new Map();
let catalogServices = [];
let selectedAppointmentTime = null;
let slotsRequestSequence = 0;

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
    const selectedInCategory = items.filter(service => selectedServices.has(service.id)).length;
    addTextElement(summary, "span", "service-category-count", selectedInCategory
      ? `${items.length} opciones · ${selectedInCategory} seleccionadas`
      : `${items.length} ${items.length === 1 ? "opción" : "opciones"}`);
    panel.appendChild(summary);

    const list = document.createElement("div");
    list.className = "service-list";

    items.forEach((service) => {
      const card = document.createElement("article");
      card.className = service.is_addon ? "service-item service-item-addon" : "service-item";
      if (selectedServices.has(service.id)) card.classList.add("is-selected");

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

      const actionRow = document.createElement("div");
      actionRow.className = "service-item-actions";
      if (service.allows_quantity) {
        const quantityLabel = document.createElement("label");
        quantityLabel.className = "service-quantity-label";
        quantityLabel.textContent = "Cantidad";
        const quantityInput = document.createElement("input");
        quantityInput.type = "number";
        quantityInput.min = "1";
        quantityInput.max = "20";
        quantityInput.step = "1";
        quantityInput.value = String(selectedServices.get(service.id)?.quantity || 1);
        quantityInput.className = "service-quantity-input";
        quantityInput.setAttribute("aria-label", "Cantidad de " + service.name);
        quantityLabel.appendChild(quantityInput);
        actionRow.appendChild(quantityLabel);
        quantityInput.addEventListener("change", () => {
          const quantity = Math.max(1, Math.min(20, Number.parseInt(quantityInput.value, 10) || 1));
          quantityInput.value = String(quantity);
if (selectedServices.has(service.id)) {
  selectedServices.get(service.id).quantity = quantity;
  renderSelection();
  loadAvailableSlots(window.elizurSupabase);
}
        });
      }

      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "service-select-button";
      addButton.textContent = selectedServices.has(service.id) ? "Agregado ✓" : "Agregar";
      addButton.setAttribute("aria-pressed", String(selectedServices.has(service.id)));
      if (selectedServices.has(service.id)) addButton.classList.add("is-selected");
      addButton.addEventListener("click", () => {
        if (selectedServices.has(service.id)) {
          selectedServices.delete(service.id);
        } else {
          const quantityInput = actionRow.querySelector("input");
          const quantity = service.allows_quantity
            ? Math.max(1, Math.min(20, Number.parseInt(quantityInput?.value || "1", 10) || 1))
            : 1;
          selectedServices.set(service.id, { service, quantity });
        }
        renderCatalog(catalogServices);
        renderSelection();
loadAvailableSlots(window.elizurSupabase);
      });
      actionRow.appendChild(addButton);
      card.appendChild(actionRow);
      list.appendChild(card);
    });

    panel.appendChild(list);
    catalogContainer.appendChild(panel);
  });
}
async function loadAvailableSlots(supabaseClient, preserveBookingDetails = false) {
  if (!supabaseClient || !appointmentDate || !availableSlots) return;

  const requestId = ++slotsRequestSequence;
  const requestedDate = appointmentDate.value;
  selectedAppointmentTime = null;
  if (continueBookingButton) continueBookingButton.disabled = true;
  if (bookingDetails && !preserveBookingDetails) bookingDetails.hidden = true;
  if (bookingContinueMessage) {
    bookingContinueMessage.textContent = "Selecciona un horario para continuar.";
  }

  const entries = Array.from(selectedServices.values());

  if (!entries.length) {
    appointmentDate.disabled = true;
    availableSlots.replaceChildren();
    addTextElement(availableSlots, "p", "", "Primero selecciona tus servicios.");
    return;
  }

  const totalDuration = entries.reduce(
    (total, { service, quantity }) =>
      total + Number(service.duration_minutes || 0) * quantity,
    0
  );

  appointmentDate.disabled = false;

  if (!appointmentDate.value) {
    availableSlots.replaceChildren();
    addTextElement(availableSlots, "p", "", "Selecciona una fecha para consultar los horarios.");
    return;
  }

  availableSlots.replaceChildren();
  addTextElement(availableSlots, "p", "", "Consultando horarios disponibles...");

const { data, error } = await supabaseClient.rpc(
    "available_slots_by_duration",
    {
      p_duration_minutes: totalDuration,
      p_date: appointmentDate.value
    }
  );

  availableSlots.replaceChildren();

  if (error) {
    addTextElement(availableSlots, "p", "", "No fue posible consultar los horarios. Intenta nuevamente.");
    console.error("Error al consultar horarios:", error);
    return;
  }

  if (!data || !data.length) {
    addTextElement(availableSlots, "p", "", "No hay horarios disponibles para esta fecha.");
    return;
  }

  data.forEach(({ slot }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "available-slot";
    button.textContent = slot.slice(0, 5);
    button.dataset.slot = slot.slice(0, 5);
    availableSlots.appendChild(button);
  });
}
appointmentDate?.addEventListener("change", () => {
  loadAvailableSlots(window.elizurSupabase);
});

availableSlots?.addEventListener("click", (event) => {
  const button = event.target.closest(".available-slot");
  if (!button || !availableSlots.contains(button)) return;

  availableSlots.querySelectorAll(".available-slot").forEach(item => {
    item.classList.remove("selected");
  });

  button.classList.add("selected");
  selectedAppointmentTime = button.dataset.slot;
  if (continueBookingButton) {
    continueBookingButton.disabled = false;
  }
  if (bookingContinueMessage) {
    const [year, month, day] = appointmentDate.value.split("-").map(Number);
    const selectedDate = new Date(year, month - 1, day).toLocaleDateString("es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    bookingContinueMessage.textContent = "Fecha seleccionada: " + selectedDate + " · Horario seleccionado: " + selectedAppointmentTime + ". Ya puedes continuar.";
  }
});

continueBookingButton?.addEventListener("click", () => {
  if (!selectedServices.size || !appointmentDate?.value || !selectedAppointmentTime) {
    if (bookingContinueMessage) {
      bookingContinueMessage.textContent = "Primero selecciona servicios, fecha y horario.";
    }
    return;
  }

  if (bookingDetails) {
    bookingDetails.hidden = false;
    bookingDetails.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

/* Formulario de envío de solicitud de cita. */
if (bookingDetails) {
  const customerNameInput = bookingDetails.querySelector("#booking-customer-name");
  const customerPhoneInput = bookingDetails.querySelector("#booking-customer-phone");
  const customerNotesInput = bookingDetails.querySelector("#booking-customer-notes");
  const bookingFields = bookingDetails.querySelector(".booking-form-grid");
  const bookingNote = bookingDetails.querySelector(".booking-form-note");

  if (bookingFields && customerNameInput && customerPhoneInput && customerNotesInput) {
    const bookingForm = document.createElement("form");
    bookingForm.id = "booking-request-form";
    bookingForm.noValidate = false;
    bookingFields.parentNode.insertBefore(bookingForm, bookingFields);
    bookingForm.appendChild(bookingFields);

    const submitButton = document.createElement("button");
    submitButton.type = "submit";
    submitButton.className = "booking-continue-button booking-submit-button";
    submitButton.textContent = "ENVIAR SOLICITUD DE CITA";
    bookingForm.appendChild(submitButton);

    const resultMessage = document.createElement("p");
    resultMessage.className = "booking-continue-message";
    resultMessage.setAttribute("role", "status");
    resultMessage.setAttribute("aria-live", "polite");
    bookingForm.appendChild(resultMessage);

    if (bookingNote) {
      bookingNote.textContent = "Al enviar, tu solicitud quedará registrada y el horario se bloqueará mientras se confirma tu cita.";
    }

    bookingForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const customerName = customerNameInput.value.trim();
      const customerPhone = customerPhoneInput.value.trim();
      const customerNotes = customerNotesInput.value.trim();
      const supabaseClient = window.elizurSupabase;

      if (!customerName || !customerPhone) {
        resultMessage.textContent = "Completa tu nombre y número de WhatsApp.";
        return;
      }

      if (!selectedServices.size || !appointmentDate.value || !selectedAppointmentTime) {
        resultMessage.textContent = "La selección de servicios, fecha u horario cambió. Vuelve a seleccionarlos.";
        return;
      }

      if (!supabaseClient) {
        resultMessage.textContent = "No hay conexión con el sistema. Intenta nuevamente.";
        return;
      }

      const entries = Array.from(selectedServices.values());
      const serviceIds = entries.map(({ service }) => Number(service.id));
      const quantities = entries.map(({ quantity }) => Number(quantity));

      submitButton.disabled = true;
      submitButton.textContent = "ENVIANDO SOLICITUD...";
      resultMessage.textContent = "Estamos registrando tu solicitud. Por favor espera.";

      const { data, error } = await supabaseClient.rpc("create_appointment", {
        p_service_ids: serviceIds,
        p_customer_name: customerName,
        p_phone: customerPhone,
        p_appointment_date: appointmentDate.value,
        p_start_time: selectedAppointmentTime,
        p_notes: customerNotes || null,
        p_quantities: quantities
      });

      if (error) {
        console.error("Error al registrar la cita:", error);
        resultMessage.textContent = error.message.includes("reserv")
          ? "Ese horario ya no está disponible. Selecciona otro horario."
          : "No fue posible registrar la solicitud. " + error.message;
        submitButton.disabled = false;
        submitButton.textContent = "ENVIAR SOLICITUD DE CITA";
        await loadAvailableSlots(supabaseClient);
        return;
      }

      const appointment = Array.isArray(data) ? (data[0] || {}) : (data || {});
      const bookingSnapshot = {
        name: customerName,
        date: appointmentDate.value,
        time: selectedAppointmentTime,
        services: entries.map(({ service, quantity }) => ({
          name: service.name,
          quantity,
          price: Number(service.price || 0),
          priceType: service.price_type,
          duration: Number(service.duration_minutes || 0)
        })),
        totalDuration: entries.reduce((total, { service, quantity }) =>
          total + Number(service.duration_minutes || 0) * quantity, 0)
      };
      const confirmation = document.createElement("section");
      confirmation.className = "booking-confirmation";
      confirmation.setAttribute("role", "status");
      confirmation.setAttribute("aria-live", "polite");

      const confirmationMark = document.createElement("div");
      confirmationMark.className = "booking-confirmation-mark";
      confirmationMark.textContent = "✓";
      confirmation.appendChild(confirmationMark);

      const eyebrow = addTextElement(confirmation, "p", "booking-confirmation-eyebrow", "ELIZUR SANZ STUDIO");
      const heading = addTextElement(confirmation, "h3", "booking-confirmation-title", "¡Gracias por elegirnos!");
      const intro = addTextElement(confirmation, "p", "booking-confirmation-intro", "Tu solicitud de cita fue recibida correctamente.");
      const appointmentStatus = String(appointment.status || "pending").toLowerCase();
      const statusLabel = appointmentStatus === "confirmed"
        ? "CITA CONFIRMADA"
        : appointmentStatus === "cancelled"
          ? "SOLICITUD CANCELADA"
          : appointmentStatus === "pending"
            ? "PENDIENTE DE CONFIRMACIÓN"
            : "SOLICITUD RECIBIDA";
      const status = addTextElement(confirmation, "p", "booking-confirmation-status", statusLabel);

      const folio = document.createElement("div");
      folio.className = "booking-confirmation-folio";
      addTextElement(folio, "span", "booking-confirmation-label", "Tu folio de solicitud");
      addTextElement(folio, "strong", "booking-confirmation-code", appointment.folio || "En proceso");
      confirmation.appendChild(folio);

      const appointmentInfo = document.createElement("div");
      appointmentInfo.className = "booking-confirmation-info";
      const [year, month, day] = bookingSnapshot.date.split("-").map(Number);
      const readableDate = new Date(year, month - 1, day).toLocaleDateString("es-MX", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
      });
      const dateInfo = document.createElement("div");
      addTextElement(dateInfo, "span", "booking-confirmation-label", "Fecha");
      addTextElement(dateInfo, "strong", "booking-confirmation-value", readableDate);
      const timeInfo = document.createElement("div");
      addTextElement(timeInfo, "span", "booking-confirmation-label", "Horario y duración aproximada");
      addTextElement(timeInfo, "strong", "booking-confirmation-value",
        bookingSnapshot.time + " · " + formatDuration(bookingSnapshot.totalDuration));
      appointmentInfo.append(dateInfo, timeInfo);
      confirmation.appendChild(appointmentInfo);

      const serviceList = document.createElement("div");
      serviceList.className = "booking-confirmation-services";
      addTextElement(serviceList, "h4", "booking-confirmation-subtitle", "Servicios solicitados");
      let estimatedTotal = 0;
      let hasFromPrice = false;
      bookingSnapshot.services.forEach((service) => {
        const line = document.createElement("div");
        line.className = "booking-confirmation-service";
        addTextElement(line, "span", "booking-confirmation-service-name",
          (service.quantity > 1 ? service.quantity + " × " : "") + service.name);
        const subtotal = service.price * service.quantity;
        estimatedTotal += subtotal;
        if (service.priceType === "from") hasFromPrice = true;
        addTextElement(line, "strong", "booking-confirmation-service-price",
          (service.priceType === "from" ? "Desde " : "") + moneyFormatter.format(subtotal));
        serviceList.appendChild(line);
      });
      confirmation.appendChild(serviceList);

      const total = document.createElement("div");
      total.className = "booking-confirmation-total";
      addTextElement(total, "span", "booking-confirmation-label",
        hasFromPrice ? "Total estimado desde" : "Total estimado");
      addTextElement(total, "strong", "booking-confirmation-total-value", moneyFormatter.format(estimatedTotal));
      confirmation.appendChild(total);

      addTextElement(confirmation, "p", "booking-confirmation-note",
        "Te contactaremos por WhatsApp para confirmar los detalles de tu cita. Conserva tu folio.");
      bookingDetails.insertBefore(confirmation, bookingForm);
      bookingForm.hidden = true;
      if (bookingContinueMessage) {
        bookingContinueMessage.textContent = "Tu solicitud fue enviada correctamente.";
      }
      await loadAvailableSlots(supabaseClient, true);
    });
  }
}

function renderSelection() {
  if (!bookingSelection) return;
  bookingSelection.replaceChildren();

  const entries = Array.from(selectedServices.entries());
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "booking-empty-state";
    addTextElement(empty, "span", "booking-empty-icon", "✧");
    addTextElement(empty, "p", "booking-empty", "Aún no has seleccionado servicios.");
    addTextElement(empty, "p", "booking-empty-hint", "Explora nuestro catálogo y agrega los servicios que deseas disfrutar.");
    bookingSelection.appendChild(empty);
    return;
  }

  const headingWrap = document.createElement("div");
  headingWrap.className = "booking-selection-heading";
  const heading = addTextElement(headingWrap, "h3", "booking-selection-title", "Resumen de tu experiencia");
  addTextElement(headingWrap, "p", "booking-selection-subtitle", `${entries.length} ${entries.length === 1 ? "servicio seleccionado" : "servicios seleccionados"}`);
  bookingSelection.appendChild(headingWrap);

  const list = document.createElement("div");
  list.className = "booking-selected-list";
  let totalPrice = 0;
  let totalDuration = 0;
  let hasVariablePrice = false;

  entries.forEach(([serviceId, entry]) => {
    const { service, quantity } = entry;
    const row = document.createElement("article");
    row.className = "booking-selected-item";

    const details = document.createElement("div");
    details.className = "booking-selected-details";
    addTextElement(details, "strong", "booking-selected-name", service.name);
    const metaParts = [];
    if (quantity > 1) metaParts.push(`Cantidad: ${quantity}`);
    metaParts.push(formatDuration(Number(service.duration_minutes || 0)) || "Duración por confirmar");
    addTextElement(details, "span", "booking-selected-meta", metaParts.join(" · "));

    const amount = document.createElement("div");
    amount.className = "booking-selected-amount";
    const subtotal = Number(service.price || 0) * quantity;
    addTextElement(amount, "strong", "booking-selected-subtotal", `${service.price_type === "from" ? "Desde " : ""}${moneyFormatter.format(subtotal)}`);
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "booking-remove-button";
    removeButton.textContent = "Quitar";
    removeButton.setAttribute("aria-label", `Quitar ${service.name} del resumen`);
    removeButton.addEventListener("click", () => {
      selectedServices.delete(serviceId);
      renderCatalog(catalogServices);
      renderSelection();
      loadAvailableSlots(window.elizurSupabase);
    });
    amount.appendChild(removeButton);
    row.append(details, amount);
    list.appendChild(row);

    totalPrice += subtotal;
    totalDuration += Number(service.duration_minutes || 0) * quantity;
    if (service.price_type === "from") hasVariablePrice = true;
  });

  bookingSelection.appendChild(list);
  const totals = document.createElement("div");
  totals.className = "booking-totals";
  const totalLabel = hasVariablePrice ? "Total estimado desde" : "Total estimado";
  addTextElement(totals, "span", "booking-total-label", totalLabel);
  addTextElement(totals, "strong", "booking-total-price", moneyFormatter.format(totalPrice));
  addTextElement(totals, "p", "booking-total-duration", `Tiempo aproximado de tu cita: ${formatDuration(totalDuration)}`);
  if (hasVariablePrice) {
    addTextElement(totals, "p", "booking-variable-note", "El importe final de los servicios con precio «Desde» se confirma según el trabajo requerido.");
  }
  bookingSelection.appendChild(totals);

  const nextStepButton = document.createElement("button");
  nextStepButton.type = "button";
  nextStepButton.className = "booking-continue-button";
  nextStepButton.textContent = "CONTINUAR A FECHA Y HORARIO →";
  nextStepButton.addEventListener("click", () => {
    const dateTimeSection = document.querySelector(".booking-date-time");
    if (dateTimeSection) {
      dateTimeSection.hidden = false;
      dateTimeSection.classList.add("is-visible");
      dateTimeSection.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
  bookingSelection.appendChild(nextStepButton);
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

  catalogServices = data || [];
  renderCatalog(catalogServices);
  renderSelection();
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


// Visor de fotografías de la galería con navegación anterior/siguiente.
(() => {
  const lightbox = document.querySelector("#gallery-lightbox");
  const lightboxImage = lightbox?.querySelector(".lightbox-image");
  const lightboxCaption = lightbox?.querySelector(".lightbox-caption");
  const lightboxCounter = lightbox?.querySelector(".lightbox-counter");
  const closeButton = lightbox?.querySelector(".lightbox-close");
  const previousButton = lightbox?.querySelector(".lightbox-prev");
  const nextButton = lightbox?.querySelector(".lightbox-next");
  const gallery = document.querySelector(".gallery-section");

  if (!lightbox || !lightboxImage || !gallery) return;

  let galleryImages = [];
  let currentIndex = 0;
  let lastFocusedElement = null;

  const refreshImages = () => {
    galleryImages = Array.from(gallery.querySelectorAll(".gallery-item img"));
  };

  const showImage = (index) => {
    if (!galleryImages.length) return;
    currentIndex = (index + galleryImages.length) % galleryImages.length;
    const image = galleryImages[currentIndex];
    const caption = image.closest(".gallery-item")?.querySelector("figcaption")?.textContent?.trim();
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt || caption || "Fotografía de Elizur Sanz Studio";
    lightboxCaption.textContent = caption || image.alt || "";
    lightboxCounter.textContent = (currentIndex + 1) + " / " + galleryImages.length;
  };

  const openLightbox = (image) => {
    refreshImages();
    currentIndex = galleryImages.indexOf(image);
    if (currentIndex < 0) return;
    lastFocusedElement = image;
    showImage(currentIndex);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    closeButton?.focus();
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    lightboxImage.removeAttribute("src");
    document.body.style.overflow = "";
    lastFocusedElement?.focus();
  };

  // Delegación global para que el visor funcione aunque las imágenes se carguen de forma diferida.
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const image = target.closest(".gallery-section .gallery-item img");
    if (image) openLightbox(image);
  });

  closeButton?.addEventListener("click", closeLightbox);
  previousButton?.addEventListener("click", () => showImage(currentIndex - 1));
  nextButton?.addEventListener("click", () => showImage(currentIndex + 1));

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") showImage(currentIndex - 1);
    if (event.key === "ArrowRight") showImage(currentIndex + 1);
  });
})();
