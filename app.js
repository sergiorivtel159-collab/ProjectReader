const STORAGE_KEY = "graphicNovelWorkshop.v1";

const emptyProject = () => ({
  activeView: "write",
  activeChapterId: "chapter-1",
  activeCharacterId: null,
  chapters: [
    {
      id: "chapter-1",
      title: "Capitulo 1",
      body: ""
    }
  ],
  characters: [],
  story: {
    premise: "",
    world: "",
    plot: ""
  },
  updatedAt: new Date().toISOString()
});

let project = loadProject();

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const elements = {
  views: $$(".view"),
  navButtons: $$(".nav-button"),
  screenTitle: $("#screenTitle"),
  primaryAddButton: $("#primaryAddButton"),
  chapterStrip: $("#chapterStrip"),
  chapterTitle: $("#chapterTitle"),
  chapterBody: $("#chapterBody"),
  characterList: $("#characterList"),
  dialog: $("#characterDialog"),
  characterName: $("#characterName"),
  portraitPreview: $("#portraitPreview"),
  portraitInput: $("#portraitInput"),
  characterLore: $("#characterLore"),
  characterPersonality: $("#characterPersonality"),
  characterIdeas: $("#characterIdeas"),
  characterActions: $("#characterActions"),
  characterDialogues: $("#characterDialogues"),
  galleryInput: $("#galleryInput"),
  galleryGrid: $("#galleryGrid"),
  saveCharacterButton: $("#saveCharacterButton"),
  deleteCharacterButton: $("#deleteCharacterButton"),
  premise: $("#premise"),
  world: $("#world"),
  plot: $("#plot")
};

function loadProject() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeProject(JSON.parse(saved)) : emptyProject();
  } catch {
    return emptyProject();
  }
}

function normalizeProject(saved) {
  const base = emptyProject();
  const merged = { ...base, ...saved };
  merged.story = { ...base.story, ...(saved.story || {}) };
  merged.chapters = Array.isArray(saved.chapters) ? saved.chapters : base.chapters;
  merged.characters = Array.isArray(saved.characters) ? saved.characters : [];
  if (!merged.chapters.length) merged.activeChapterId = null;
  return merged;
}

function saveProject() {
  project.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function activeChapter() {
  let chapter = project.chapters.find((item) => item.id === project.activeChapterId);
  if (!chapter && project.chapters.length) {
    chapter = project.chapters[0];
    project.activeChapterId = chapter.id;
  }
  return chapter;
}

function activeCharacter() {
  return project.characters.find((item) => item.id === project.activeCharacterId);
}

function switchView(view) {
  project.activeView = view;
  elements.views.forEach((section) => section.classList.toggle("active", section.dataset.view === view));
  elements.navButtons.forEach((button) => button.classList.toggle("active", button.dataset.target === view));
  updateTopbar();
  saveProject();
}

function updateTopbar() {
  const isWriting = project.activeView === "write";
  elements.chapterTitle.classList.toggle("active", isWriting);
  elements.screenTitle.classList.toggle("hidden", isWriting);
  elements.primaryAddButton.classList.toggle("hidden", project.activeView === "story");

  if (project.activeView === "characters") {
    elements.screenTitle.textContent = "PERSONAJES";
  }

  if (project.activeView === "story") {
    elements.screenTitle.textContent = "HISTORIA";
  }
}

function renderChapters() {
  elements.chapterStrip.innerHTML = "";

  if (!project.chapters.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "Sin capitulos - toca + para crear<span>--</span>";
    elements.chapterStrip.appendChild(empty);
    elements.chapterBody.hidden = true;
    elements.chapterTitle.value = "CAPITULOS";
    return;
  }

  elements.chapterBody.hidden = false;

  project.chapters.forEach((chapter, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chapter-tab${chapter.id === project.activeChapterId ? " active" : ""}`;
    button.innerHTML = `<strong>${escapeHtml(chapter.title || `Capitulo ${index + 1}`)}</strong>`;
    button.addEventListener("click", () => {
      project.activeChapterId = chapter.id;
      bindChapter();
      renderChapters();
      saveProject();
    });
    elements.chapterStrip.appendChild(button);
  });
}

function bindChapter() {
  const chapter = activeChapter();
  if (!chapter) return;
  elements.chapterTitle.value = chapter.title;
  elements.chapterBody.value = chapter.body;
  updateTopbar();
}

function addChapter() {
  const chapter = {
    id: uid("chapter"),
    title: `Capitulo ${project.chapters.length + 1}`,
    body: ""
  };
  project.chapters.push(chapter);
  project.activeChapterId = chapter.id;
  bindChapter();
  renderChapters();
  saveProject();
  elements.chapterTitle.focus();
}

function renderCharacters() {
  elements.characterList.innerHTML = "";
  if (project.characters.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "Sin personajes - toca + para crear<span>--</span>";
    empty.addEventListener("click", addCharacter);
    elements.characterList.appendChild(empty);
    return;
  }

  project.characters.forEach((character) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "character-card";
    button.innerHTML = `
      ${character.portrait ? `<img class="avatar" src="${character.portrait}" alt="">` : `<div class="avatar empty"></div>`}
      <div>
        <strong>${escapeHtml(character.name || "Personaje sin nombre")}</strong>
        <small>${escapeHtml(character.lore || character.personality || "Sin notas")}</small>
      </div>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
    `;
    button.querySelector("svg").setAttribute("style", "width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;color:var(--muted)");
    button.addEventListener("click", () => openCharacter(character.id));
    elements.characterList.appendChild(button);
  });
}

function addCharacter() {
  const character = {
    id: uid("character"),
    name: "Nuevo personaje",
    portrait: "",
    lore: "",
    personality: "",
    ideas: "",
    actions: "",
    dialogues: "",
    gallery: []
  };
  project.characters.push(character);
  project.activeCharacterId = character.id;
  renderCharacters();
  saveProject();
  openCharacter(character.id);
}

function openCharacter(id) {
  project.activeCharacterId = id;
  const character = activeCharacter();
  if (!character) return;

  elements.characterName.value = character.name;
  elements.portraitPreview.src = character.portrait || "";
  elements.characterLore.value = character.lore;
  elements.characterPersonality.value = character.personality;
  elements.characterIdeas.value = character.ideas;
  elements.characterActions.value = character.actions;
  elements.characterDialogues.value = character.dialogues;
  renderGallery(character);
  elements.dialog.showModal();
}

function collectCharacter() {
  const character = activeCharacter();
  if (!character) return;

  character.name = elements.characterName.value.trim() || "Personaje sin nombre";
  character.lore = elements.characterLore.value;
  character.personality = elements.characterPersonality.value;
  character.ideas = elements.characterIdeas.value;
  character.actions = elements.characterActions.value;
  character.dialogues = elements.characterDialogues.value;
  saveProject();
  renderCharacters();
}

function renderGallery(character) {
  elements.galleryGrid.innerHTML = "";
  character.gallery.forEach((src, index) => {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.innerHTML = `<img src="${src}" alt=""><button type="button" aria-label="Quitar imagen">x</button>`;
    item.querySelector("button").addEventListener("click", () => {
      character.gallery.splice(index, 1);
      renderGallery(character);
      saveProject();
    });
    elements.galleryGrid.appendChild(item);
  });
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => resolve(reader.result);
      image.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function addPortrait(file) {
  const character = activeCharacter();
  if (!character || !file) return;
  character.portrait = await readImage(file);
  elements.portraitPreview.src = character.portrait;
  saveProject();
  renderCharacters();
}

async function addGalleryImages(files) {
  const character = activeCharacter();
  if (!character) return;
  const images = await Promise.all(Array.from(files).map(readImage));
  character.gallery.push(...images);
  renderGallery(character);
  saveProject();
}

function bindStory() {
  elements.premise.value = project.story.premise;
  elements.world.value = project.story.world;
  elements.plot.value = project.story.plot;
}

function collectChapter() {
  const chapter = activeChapter();
  if (!chapter) return;
  chapter.title = elements.chapterTitle.value.trim() || "Capitulo sin titulo";
  chapter.body = elements.chapterBody.value;
  saveProject();
  renderChapters();
  updateTopbar();
}

function collectStory() {
  project.story.premise = elements.premise.value;
  project.story.world = elements.world.value;
  project.story.plot = elements.plot.value;
  saveProject();
}

function escapeHtml(value = "") {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

elements.navButtons.forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.target));
});

elements.primaryAddButton.addEventListener("click", () => {
  if (project.activeView === "write") addChapter();
  if (project.activeView === "characters") addCharacter();
});

elements.chapterTitle.addEventListener("input", collectChapter);
elements.chapterBody.addEventListener("input", collectChapter);

elements.saveCharacterButton.addEventListener("click", collectCharacter);
elements.deleteCharacterButton.addEventListener("click", () => {
  const character = activeCharacter();
  if (!character) return;
  project.characters = project.characters.filter((item) => item.id !== character.id);
  project.activeCharacterId = null;
  elements.dialog.close();
  renderCharacters();
  saveProject();
});

[
  elements.characterName,
  elements.characterLore,
  elements.characterPersonality,
  elements.characterIdeas,
  elements.characterActions,
  elements.characterDialogues
].forEach((input) => input.addEventListener("input", collectCharacter));

elements.portraitInput.addEventListener("change", (event) => addPortrait(event.target.files[0]));
elements.galleryInput.addEventListener("change", (event) => addGalleryImages(event.target.files));
elements.premise.addEventListener("input", collectStory);
elements.world.addEventListener("input", collectStory);
elements.plot.addEventListener("input", collectStory);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch(() => {});
}

renderChapters();
bindChapter();
renderCharacters();
bindStory();
switchView(project.activeView || "write");
