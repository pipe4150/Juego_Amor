import { LEVELS, ROUNDS_TO_RELEASE } from "./constants.js";
import {
  addStarterChallenges,
  chooseRandom,
  createId,
  createSalt,
  derivePasswordDigest,
  loadState,
  saveState
} from "./services/storage.js";
import { getAvailableChallenges } from "./services/challenges.js";
import { renderAuth, renderFatal, renderGame } from "./ui.js";
import "./styles.css";

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
let state;
let currentAccountId = null;
let timerInterval = null;
let toastTimeout = null;
let authBusy = false;
let selectedProfileIndex = null;

function notify(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.add("hidden"), 5000);
}

function persist(nextState) {
  try {
    saveState(nextState);
    state = nextState;
    return true;
  } catch (error) {
    console.error("No se pudieron guardar los datos locales:", error);
    notify("No se pudieron guardar los cambios. Revisa el espacio disponible en el navegador.");
    return false;
  }
}

function updateState(update) {
  const nextState = structuredClone(state);
  update(nextState);
  return persist(nextState);
}

function stopTimer() {
  if (timerInterval !== null) window.clearInterval(timerInterval);
  timerInterval = null;
}

function startTimer() {
  stopTimer();
  if (!state.activeChallenge || !state.activeChallenge.started ||
      state.activeChallenge.remainingSeconds <= 0) return;

  timerInterval = window.setInterval(() => {
    if (!state.activeChallenge || !state.activeChallenge.started) {
      stopTimer();
      return;
    }

    const saved = updateState(nextState => {
      nextState.activeChallenge.remainingSeconds = Math.max(
        0,
        nextState.activeChallenge.remainingSeconds - 1
      );
    });
    if (saved) render();
    if (state.activeChallenge.remainingSeconds <= 0) stopTimer();
  }, 1000);
}

function render() {
  if (!state.accounts.length || !currentAccountId) {
    stopTimer();
    const openSection = app.querySelector(".lobby-section[open]")?.dataset.section;
    app.innerHTML = renderAuth(state, authBusy, selectedProfileIndex);
    if (openSection) {
      const section = Array.from(app.querySelectorAll(".lobby-section"))
        .find(item => item.dataset.section === openSection);
      if (section) section.open = true;
    }
    return;
  }

  const account = state.accounts.find(item => item.id === currentAccountId);
  if (!account) {
    currentAccountId = null;
    render();
    return;
  }

  app.innerHTML = renderGame(state, account);
  if (state.activeChallenge && state.activeChallenge.started) startTimer();
}

async function createAccount(event) {
  event.preventDefault();
  if (authBusy) return;

  const form = event.target;
  const values = new FormData(form);
  const name = String(values.get("name") || "").trim();
  const password = String(values.get("password") || "");
  const confirm = String(values.get("confirm") || "");

  if (selectedProfileIndex !== 0 && selectedProfileIndex !== 1) {
    return notify("Elige primero el gato que te representa.");
  }
  if (state.accounts.length >= 2) return notify("Ya existen las dos cuentas locales permitidas.");
  if (state.accounts.some((account, index) => {
    const profileIndex = account.profileIndex === 0 || account.profileIndex === 1
      ? account.profileIndex
      : index;
    return profileIndex === selectedProfileIndex;
  })) {
    return notify("Ese perfil ya tiene una cuenta. Elige el gato para entrar.");
  }
  if (name.length < 2 || name.length > 24) return notify("El nombre debe tener entre 2 y 24 caracteres.");
  if (state.accounts.some(account => account.name.toLowerCase() === name.toLowerCase())) {
    return notify("Ese nombre de usuario ya existe; elijan otro.");
  }
  if (password.length < 8) return notify("La contraseña debe tener al menos 8 caracteres.");
  if (password !== confirm) return notify("Las contraseñas no coinciden.");

  authBusy = true;
  render();
  try {
    for (const existing of state.accounts) {
      if (await derivePasswordDigest(password, existing.salt) === existing.digest) {
        throw new Error("Cada cuenta debe tener una contraseña distinta.");
      }
    }

    const salt = createSalt();
    const account = {
      id: createId("account"),
      name,
      profileIndex: selectedProfileIndex,
      salt,
      digest: await derivePasswordDigest(password, salt)
    };
    const nextState = structuredClone(state);
    nextState.accounts.push(account);
    nextState.ideas[account.id] = Object.fromEntries(LEVELS.map(level => [level, []]));
    if (nextState.accounts.length === 1) addStarterChallenges(nextState, account.id);
    if (!persist(nextState)) return;

    currentAccountId = account.id;
    notify(`Cuenta local de ${name} creada. La segunda persona puede crear su propia cuenta.`);
  } catch (error) {
    console.error("Error creando la cuenta local:", error);
    notify(error instanceof Error ? error.message : "No se pudo crear la cuenta.");
  } finally {
    authBusy = false;
    render();
  }
}

async function login(event) {
  event.preventDefault();
  if (authBusy) return;

  const form = event.target;
  const values = new FormData(form);
  const name = String(values.get("name") || "");
  const password = String(values.get("password") || "");
  const account = state.accounts.find(item => item.name === name);
  if (!account) return notify("Usuario o contraseña incorrectos.");

  authBusy = true;
  render();
  try {
    const digest = await derivePasswordDigest(password, account.salt);
    if (digest !== account.digest) {
      notify("Usuario o contraseña incorrectos.");
      return;
    }
    currentAccountId = account.id;
  } catch (error) {
    console.error("Error verificando la cuenta local:", error);
    notify(error instanceof Error ? error.message : "No se pudo verificar la cuenta.");
  } finally {
    authBusy = false;
    render();
  }
}

function addLobbyEntry(event) {
  event.preventDefault();
  const form = event.target;
  const list = form.dataset.lobbyList;
  if (list !== "agreements" && list !== "rules") {
    return notify("No se pudo identificar la sección.");
  }

  const input = form.elements.namedItem("entry");
  if (!(input instanceof HTMLInputElement)) {
    return notify("No se encontró el campo para añadir contenido.");
  }

  const text = input.value.trim();
  if (!text) {
    input.focus();
    return notify("Escribe un elemento antes de agregarlo.");
  }
  if (!Array.isArray(state[list])) {
    return notify("No se pudo cargar el contenido de esta sección.");
  }

  if (updateState(nextState => { nextState[list].push(text); })) {
    render();
    const nextInput = app.querySelector(`#lobby-${list}`);
    if (nextInput instanceof HTMLInputElement) nextInput.focus();
  }
}

function removeLobbyEntry(button) {
  const list = button.dataset.list;
  const index = Number(button.dataset.index);
  if ((list !== "agreements" && list !== "rules") ||
      !Array.isArray(state[list]) ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= state[list].length) {
    return notify("No se pudo quitar ese elemento.");
  }

  if (updateState(nextState => { nextState[list].splice(index, 1); })) render();
}

function handleAction(button) {
  const action = button.dataset.action;

  if (action === "select-profile") {
    const profileIndex = Number(button.dataset.profileIndex);
    if (profileIndex !== 0 && profileIndex !== 1) return notify("No se reconoció este perfil.");
    selectedProfileIndex = profileIndex;
    render();
    const field = app.querySelector(".profile-form input:not([type='hidden'])");
    if (field instanceof HTMLInputElement) field.focus();
    return;
  }

  if (action === "clear-profile") {
    selectedProfileIndex = null;
    render();
    return;
  }

  if (action === "remove-lobby-entry") {
    removeLobbyEntry(button);
    return;
  }

  if (action === "toggle-password") {
    const input = document.getElementById(button.dataset.target);
    if (!(input instanceof HTMLInputElement) || !app.contains(input)) {
      return notify("No se encontró el campo de contraseña.");
    }

    const isVisible = input.type === "password";
    input.type = isVisible ? "text" : "password";
    button.dataset.visible = String(isVisible);
    button.setAttribute("aria-pressed", String(isVisible));
    button.setAttribute("aria-label", isVisible ? "Ocultar contraseña" : "Mostrar contraseña");
    return;
  }

  if (action === "level") {
    if (!LEVELS.includes(button.dataset.level)) return notify("Nivel no reconocido.");
    if (updateState(nextState => { nextState.level = button.dataset.level; })) render();
    return;
  }

  if (action === "draw") {
    if (state.activeChallenge || state.paused) return notify("Terminen o pausen primero la ronda actual.");
    const ideas = getAvailableChallenges(state);
    if (!ideas.length) return notify("No hay retos disponibles para sortear.");

    const idea = chooseRandom(ideas);
    if (updateState(nextState => {
      nextState.activeChallenge = {
        id: idea.id,
        text: idea.text,
        ownerName: idea.ownerName,
        level: idea.level,
        minutes: idea.minutes,
        restraint: idea.restraint,
        accepted: [],
        started: false,
        remainingSeconds: idea.minutes * 60
      };
    })) render();
    return;
  }

  if (action === "accept") {
    const account = state.accounts.find(item => item.id === button.dataset.id);
    if (!state.activeChallenge || state.activeChallenge.started || !account) {
      return notify("No se pudo registrar la aceptación.");
    }
    if (updateState(nextState => {
      const challenge = nextState.activeChallenge;
      if (!challenge.accepted.includes(account.id)) challenge.accepted.push(account.id);
      if (challenge.accepted.length === nextState.accounts.length) {
        challenge.started = true;
        if (challenge.restraint) nextState.restraint = { rounds: 0 };
      }
    })) render();
    return;
  }

  if (action === "complete") {
    const challenge = state.activeChallenge;
    if (!challenge || !challenge.started) return notify("No hay una ronda activa que completar.");
    if (challenge.minutes && challenge.remainingSeconds > 0) {
      return notify("El reloj sigue en marcha. Cualquiera puede pausar o salir en cualquier momento.");
    }
    stopTimer();
    if (updateState(nextState => {
      if (nextState.restraint) {
        nextState.restraint.rounds += 1;
        if (nextState.restraint.rounds >= ROUNDS_TO_RELEASE) nextState.restraint = null;
      }
      nextState.activeChallenge = null;
      nextState.turnIndex = (nextState.turnIndex + 1) % nextState.accounts.length;
    })) render();
    return;
  }

  if (action === "pause") {
    stopTimer();
    if (updateState(nextState => {
      nextState.activeChallenge = null;
      nextState.restraint = null;
      nextState.paused = true;
      nextState.resumeConsent = [];
    })) {
      render();
      notify("Sesión detenida. Reto cancelado y cualquier restricción liberada.");
    }
    return;
  }

  if (action === "release") {
    if (updateState(nextState => { nextState.restraint = null; })) {
      render();
      notify("Restricción liberada ahora.");
    }
    return;
  }

  if (action === "resume") {
    if (!state.paused || !state.accounts.some(item => item.id === button.dataset.id)) {
      return notify("No se pudo registrar la confirmación.");
    }
    if (updateState(nextState => {
      if (!nextState.resumeConsent.includes(button.dataset.id)) nextState.resumeConsent.push(button.dataset.id);
      if (nextState.resumeConsent.length === nextState.accounts.length) nextState.paused = false;
    })) render();
    return;
  }

  if (action === "logout") {
    stopTimer();
    currentAccountId = null;
    selectedProfileIndex = null;
    render();
  }
}

app.addEventListener("submit", event => {
  const form = event.target;
  if (form.id === "create-account-form") void createAccount(event);
  else if (form.id === "login-form") void login(event);
  else if (form instanceof HTMLFormElement && form.dataset.lobbyList) addLobbyEntry(event);
});

app.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (button && app.contains(button)) handleAction(button);
});

try {
  state = loadState();
  render();
} catch (error) {
  console.error("Error inicializando la app:", error);
  app.innerHTML = renderFatal(error instanceof Error ? error.message : "Error desconocido al leer los datos.");
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(error => console.error("No se pudo registrar el modo instalable:", error));
  });
}
