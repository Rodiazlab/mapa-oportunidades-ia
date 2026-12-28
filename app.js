// Configuración pública de Supabase (publishable key pensada para navegador + RLS)
const SUPABASE_URL = "https://bzqytbzomkowemosfwgf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Ps6HYpvTpGr9U2wlpk7Fdw_HDE3k0jQ";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// Estado en memoria (siempre sincronizado con Supabase; sin localStorage)
let allOpportunities = [];

// Referencias al DOM
const connectionStatus = document.getElementById("connectionStatus");
const opportunityForm = document.getElementById("opportunityForm");
const formFeedback = document.getElementById("formFeedback");
const submitBtn = document.getElementById("submitBtn");

const filterCountry = document.getElementById("filterCountry");
const filterCity = document.getElementById("filterCity");
const filterCategory = document.getElementById("filterCategory");
const sortBy = document.getElementById("sortBy");
const refreshBtn = document.getElementById("refreshBtn");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");

const statTotal = document.getElementById("statTotal");
const statCities = document.getElementById("statCities");
const statCountries = document.getElementById("statCountries");
const statLikes = document.getElementById("statLikes");
const resultsMeta = document.getElementById("resultsMeta");
const opportunitiesList = document.getElementById("opportunitiesList");

function setConnectionStatus(state, message) {
  connectionStatus.className = `status-pill ${state}`;
  connectionStatus.querySelector(".status-text").textContent = message;
}

function setFormFeedback(message, type = "") {
  formFeedback.textContent = message;
  formFeedback.className = `form-feedback ${type ? `is-${type}` : ""}`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function formatDate(isoDate) {
  if (!isoDate) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function getPotentialClass(potential) {
  const value = (potential || "").toLowerCase();
  if (value === "alto") return "badge-potential-alto";
  if (value === "medio") return "badge-potential-medio";
  return "badge-potential-bajo";
}

// Rellena los selectores de país, ciudad y categoría con los datos reales de Supabase
function updateFilterOptions(opportunities) {
  const previousCountry = filterCountry.value;
  const previousCity = filterCity.value;
  const previousCategory = filterCategory.value;

  const countries = [...new Set(opportunities.map((o) => o.country).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
  const cities = [...new Set(opportunities.map((o) => o.city).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
  const categories = [...new Set(opportunities.map((o) => o.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es")
  );

  populateSelect(filterCountry, "Todos los países", countries, previousCountry);
  populateSelect(filterCity, "Todas las ciudades", cities, previousCity);
  populateSelect(filterCategory, "Todas las categorías", categories, previousCategory);
}

function populateSelect(selectEl, placeholder, items, selectedValue) {
  selectEl.innerHTML = "";
  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = placeholder;
  selectEl.appendChild(defaultOption);

  items.forEach((item) => {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    if (item === selectedValue) {
      option.selected = true;
    }
    selectEl.appendChild(option);
  });
}

function updateStats(opportunities) {
  const uniqueCities = new Set(
    opportunities.map((o) => `${(o.city || "").trim().toLowerCase()}|${(o.country || "").trim().toLowerCase()}`)
  );
  const uniqueCountries = new Set(
    opportunities.map((o) => (o.country || "").trim().toLowerCase()).filter(Boolean)
  );
  const totalLikes = opportunities.reduce((sum, o) => sum + (Number(o.likes) || 0), 0);

  statTotal.textContent = opportunities.length;
  statCities.textContent = opportunities.length ? uniqueCities.size : 0;
  statCountries.textContent = uniqueCountries.size;
  statLikes.textContent = totalLikes;
}

function getFilteredOpportunities() {
  const country = filterCountry.value;
  const city = filterCity.value;
  const category = filterCategory.value;
  const order = sortBy.value;

  const filtered = allOpportunities.filter((item) => {
    if (country && item.country !== country) return false;
    if (city && item.city !== city) return false;
    if (category && item.category !== category) return false;
    return true;
  });

  if (order === "likes") {
    filtered.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  } else {
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  return filtered;
}

function renderOpportunities() {
  const filtered = getFilteredOpportunities();

  if (allOpportunities.length === 0) {
    resultsMeta.textContent = "Aún no hay oportunidades publicadas.";
    opportunitiesList.innerHTML = `
      <div class="empty-state">
        <h3>Sé la primera persona en publicar</h3>
        <p>Añade una oportunidad en el formulario de la izquierda y aparecerá aquí para todo el mundo.</p>
      </div>
    `;
    return;
  }

  resultsMeta.textContent =
    filtered.length === allOpportunities.length
      ? `Mostrando ${filtered.length} oportunidades públicas`
      : `Mostrando ${filtered.length} de ${allOpportunities.length} oportunidades`;

  if (filtered.length === 0) {
    opportunitiesList.innerHTML = `
      <div class="empty-state">
        <h3>No hay coincidencias con esos filtros</h3>
        <p>Prueba a limpiar los filtros o seleccionar otra ciudad, país o categoría.</p>
      </div>
    `;
    return;
  }

  opportunitiesList.innerHTML = filtered
    .map(
      (opp) => `
      <article class="opp-card" data-id="${opp.id}">
        <div class="opp-badges">
          <div class="badge-group">
            <span class="badge badge-category">${escapeHtml(opp.category)}</span>
            <span class="badge badge-location">${escapeHtml(opp.city)}, ${escapeHtml(opp.country)}</span>
          </div>
          <span class="badge ${getPotentialClass(opp.potential)}">
            Potencial ${escapeHtml(opp.potential)}
          </span>
        </div>

        <h3 class="opp-title">${escapeHtml(opp.name)}</h3>

        <div class="opp-block">
          <span class="opp-block-label">Problema</span>
          <p>${escapeHtml(opp.problem)}</p>
        </div>

        <div class="opp-block is-ai">
          <span class="opp-block-label">Solución con IA</span>
          <p>${escapeHtml(opp.ai_solution)}</p>
        </div>

        <div class="opp-footer">
          <span class="opp-date">${escapeHtml(formatDate(opp.created_at))}</span>
          <button
            type="button"
            class="like-btn"
            data-like-id="${opp.id}"
            aria-label="Dar like a ${escapeHtml(opp.name)}"
          >
            <span class="like-heart" aria-hidden="true">♥</span>
            <span>${Number(opp.likes) || 0}</span>
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

// 1. Leer TODAS las oportunidades desde Supabase
async function loadOpportunities() {
  try {
    refreshBtn.disabled = true;

    const { data, error } = await supabaseClient
      .from("opportunities")
      .select("id, name, city, country, problem, ai_solution, category, potential, likes, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    allOpportunities = data || [];
    setConnectionStatus("is-connected", "Conectado a Supabase · Público");
    updateStats(allOpportunities);
    updateFilterOptions(allOpportunities);
    renderOpportunities();
  } catch (err) {
    console.error("Error cargando oportunidades:", err);
    setConnectionStatus("is-error", "Error de conexión con Supabase");
    resultsMeta.textContent = "No se pudieron cargar las oportunidades.";
    opportunitiesList.innerHTML = `
      <div class="empty-state">
        <h3>Error al leer datos desde Supabase</h3>
        <p>${escapeHtml(err.message || "Revisa tu conexión a internet e inténtalo de nuevo.")}</p>
      </div>
    `;
  } finally {
    refreshBtn.disabled = false;
  }
}

// 2. Insertar nueva oportunidad en Supabase y recargar lista
async function handlePublish(event) {
  event.preventDefault();
  setFormFeedback("");

  const formData = new FormData(opportunityForm);
  const payload = {
    name: String(formData.get("name") || "").trim(),
    city: String(formData.get("city") || "").trim(),
    country: String(formData.get("country") || "").trim(),
    category: String(formData.get("category") || "").trim(),
    potential: String(formData.get("potential") || "").trim(),
    problem: String(formData.get("problem") || "").trim(),
    ai_solution: String(formData.get("ai_solution") || "").trim(),
    likes: 0,
  };

  if (
    !payload.name ||
    !payload.city ||
    !payload.country ||
    !payload.category ||
    !payload.potential ||
    !payload.problem ||
    !payload.ai_solution
  ) {
    setFormFeedback("Completa todos los campos obligatorios.", "error");
    return;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = "Publicando…";

    const { error } = await supabaseClient
      .from("opportunities")
      .insert([payload]);

    if (error) throw error;

    opportunityForm.reset();
    setFormFeedback("¡Oportunidad publicada en Supabase!", "success");

    // Recargamos desde Supabase para reflejar siempre el estado real compartido
    await loadOpportunities();
  } catch (err) {
    console.error("Error al publicar oportunidad:", err);
    setFormFeedback(`No se pudo publicar: ${err.message || "error inesperado"}`, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Publicar oportunidad";
  }
}

// 3. Actualizar likes en Supabase (atómico con RPC) y recargar lista
async function handleLike(opportunityId, buttonEl) {
  try {
    buttonEl.disabled = true;

    const { error } = await supabaseClient.rpc("increment_opportunity_likes", {
      p_opportunity_id: opportunityId,
    });

    if (error) throw error;

    // Recargamos la lista completa desde Supabase
    await loadOpportunities();
  } catch (err) {
    console.error("Error al actualizar like:", err);
    alert(`No se pudo registrar el like: ${err.message || "error inesperado"}`);
    buttonEl.disabled = false;
  }
}

// Eventos
opportunityForm.addEventListener("submit", handlePublish);

[filterCountry, filterCity, filterCategory, sortBy].forEach((el) => {
  el.addEventListener("change", renderOpportunities);
});

refreshBtn.addEventListener("click", loadOpportunities);

clearFiltersBtn.addEventListener("click", () => {
  filterCountry.value = "";
  filterCity.value = "";
  filterCategory.value = "";
  sortBy.value = "recent";
  renderOpportunities();
});

opportunitiesList.addEventListener("click", (event) => {
  const btn = event.target.closest(".like-btn");
  if (!btn) return;
  const id = Number(btn.dataset.likeId);
  if (Number.isFinite(id)) {
    handleLike(id, btn);
  }
});

// Carga inicial desde Supabase
loadOpportunities();
