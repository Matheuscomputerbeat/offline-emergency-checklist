/**
 * app.js — lógica principal do checklist.
 * Observação: propositalmente sem frameworks para mostrar domínio de JS "raiz".
 */

const STORAGE_KEY = "emergency_checklist_state_v1";

/** Dados iniciais (você pode alterar livremente) */
const DEFAULT_ITEMS = [
  { id: crypto.randomUUID(), title: "Água potável (2L por pessoa/dia)", category: "Água", note: "", done: false },
  { id: crypto.randomUUID(), title: "Comida não perecível (3 dias)", category: "Alimentos", note: "Enlatados, barras, etc.", done: false },
  { id: crypto.randomUUID(), title: "Lanterna", category: "Energia", note: "Com pilhas extras", done: false },
  { id: crypto.randomUUID(), title: "Kit de primeiros socorros", category: "Saúde", note: "Gaze, curativos, antisséptico", done: false },
  { id: crypto.randomUUID(), title: "Medicamentos de uso contínuo", category: "Saúde", note: "Separar extras se possível", done: false },
  { id: crypto.randomUUID(), title: "Cópias de documentos", category: "Documentos", note: "RG/CPF, contatos, endereço", done: false },
  { id: crypto.randomUUID(), title: "Lista de contatos de emergência", category: "Documentos", note: "Impressa + no celular", done: false },
  { id: crypto.randomUUID(), title: "Cobertor / manta térmica", category: "Abrigo", note: "", done: false },
  { id: crypto.randomUUID(), title: "Apito", category: "Sinalização", note: "Para chamar atenção", done: false },
];

/** Estado do app */
let state = loadState();

/** Elementos do DOM */
const elList = document.getElementById("list");
const elSearch = document.getElementById("search");
const elCategory = document.getElementById("category");
const elStatus = document.getElementById("status");
const elProgressBar = document.getElementById("progress-bar");
const elProgressText = document.getElementById("progress-text");

const btnReset = document.getElementById("btn-reset");
const btnExport = document.getElementById("btn-export");
const fileImport = document.getElementById("file-import");
const btnAdd = document.getElementById("btn-add");

const dialog = document.getElementById("dialog");
const form = document.getElementById("dialog-form");
const inputTitle = document.getElementById("new-title");
const inputCategory = document.getElementById("new-category");
const inputNote = document.getElementById("new-note");

/** PWA: registra o Service Worker (quando suportado) */
registerServiceWorker();

/** Eventos */
elSearch.addEventListener("input", render);
elCategory.addEventListener("change", render);
elStatus.addEventListener("change", render);

btnReset.addEventListener("click", () => {
  if (!confirm("Resetar tudo? Isso vai apagar seus dados locais.")) return;
  state = { items: structuredClone(DEFAULT_ITEMS) };
  saveState(state);
  render();
});

btnExport.addEventListener("click", exportJson);

fileImport.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = JSON.parse(text);

    // Validação simples (junior-friendly)
    if (!imported?.items || !Array.isArray(imported.items)) {
      alert("Arquivo inválido.");
      return;
    }

    state = { items: imported.items };
    saveState(state);
    render();
    alert("Importado com sucesso ✅");
  } catch {
    alert("Não foi possível importar esse arquivo.");
  } finally {
    fileImport.value = "";
  }
});

btnAdd.addEventListener("click", () => {
  inputTitle.value = "";
  inputCategory.value = "";
  inputNote.value = "";
  dialog.showModal();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const title = inputTitle.value.trim();
  const category = inputCategory.value.trim();
  const note = inputNote.value.trim();

  if (title.length < 2 || category.length < 2) return;

  state.items.unshift({
    id: crypto.randomUUID(),
    title,
    category,
    note,
    done: false
  });

  saveState(state);
  dialog.close();
  render();
});

/** Render inicial */
hydrateCategorySelect();
render();

/** -------------------------
 * Funções
 * --------------------------*/

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { items: structuredClone(DEFAULT_ITEMS) };

  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.items || !Array.isArray(parsed.items)) {
      return { items: structuredClone(DEFAULT_ITEMS) };
    }
    return parsed;
  } catch {
    return { items: structuredClone(DEFAULT_ITEMS) };
  }
}

function saveState(next) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function getFilters() {
  const q = elSearch.value.trim().toLowerCase();
  const category = elCategory.value;
  const status = elStatus.value;

  return { q, category, status };
}

function applyFilters(items, { q, category, status }) {
  return items
    .filter((it) => {
      if (category !== "all" && it.category !== category) return false;
      if (status === "done" && !it.done) return false;
      if (status === "todo" && it.done) return false;

      if (q) {
        const hay = `${it.title} ${it.category} ${it.note ?? ""}`.toLowerCase();
        return hay.includes(q);
      }

      return true;
    });
}

function render() {
  const filters = getFilters();
  const visible = applyFilters(state.items, filters);

  elList.innerHTML = "";
  visible.forEach((it) => elList.appendChild(renderItem(it)));

  updateProgress();
  hydrateCategorySelect();
}

function renderItem(item) {
  const li = document.createElement("li");
  li.className = "item";

  const left = document.createElement("div");
  left.className = "item__left";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "checkbox";
  checkbox.checked = Boolean(item.done);
  checkbox.addEventListener("change", () => {
    item.done = checkbox.checked;
    saveState(state);
    updateProgress();
  });

  const meta = document.createElement("div");
  meta.className = "item__meta";

  const title = document.createElement("p");
  title.className = "item__title";
  title.textContent = item.title;

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = item.category;

  const note = document.createElement("p");
  note.className = "item__note";
  note.textContent = item.note ? item.note : "—";

  meta.append(title, badge, note);
  left.append(checkbox, meta);

  const actions = document.createElement("div");
  actions.className = "item__actions";

  const btnEdit = document.createElement("button");
  btnEdit.className = "icon-btn";
  btnEdit.type = "button";
  btnEdit.textContent = "Editar";
  btnEdit.addEventListener("click", () => editItem(item));

  const btnRemove = document.createElement("button");
  btnRemove.className = "icon-btn icon-btn--danger";
  btnRemove.type = "button";
  btnRemove.textContent = "Excluir";
  btnRemove.addEventListener("click", () => {
    if (!confirm("Excluir este item?")) return;
    state.items = state.items.filter((x) => x.id !== item.id);
    saveState(state);
    render();
  });

  actions.append(btnEdit, btnRemove);

  li.append(left, actions);
  return li;
}

function editItem(item) {
  const title = prompt("Nome do item:", item.title);
  if (title === null) return;

  const category = prompt("Categoria:", item.category);
  if (category === null) return;

  const note = prompt("Observação (opcional):", item.note ?? "");
  if (note === null) return;

  item.title = title.trim();
  item.category = category.trim();
  item.note = note.trim();

  saveState(state);
  render();
}

function hydrateCategorySelect() {
  const categories = Array.from(new Set(state.items.map((it) => it.category))).sort((a,b)=>a.localeCompare(b));
  const current = elCategory.value;

  // Recria options sem duplicar
  elCategory.innerHTML = '<option value="all">Todas</option>';
  categories.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    elCategory.appendChild(opt);
  });

  // Mantém seleção atual quando possível
  if (current && (current === "all" || categories.includes(current))) {
    elCategory.value = current;
  }
}

function updateProgress() {
  const total = state.items.length || 1;
  const done = state.items.filter((i) => i.done).length;
  const pct = Math.round((done / total) * 100);

  elProgressBar.style.width = `${pct}%`;
  elProgressText.textContent = `${pct}% concluído (${done}/${total})`;
}

function exportJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "emergency-checklist.json";
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js");
    } catch {
      // Se falhar, o app ainda funciona normal (só sem offline)
    }
  });
}
