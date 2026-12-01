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
import { renderAuth, renderFatal, renderGame } from "./ui.js";
import "./styles.css";

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
let state;
let currentAccountId = null;
let timerInterval = null;
let toastTimeout = null;
let authBusy = false;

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
    app.innerHTML = renderAuth(state, authBusy);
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

function getAccountIdeas(stateData, accountId, level) {
  if (!stateData.ideas[accountId]) stateData.ideas[accountId] = {};
  if (!stateData.ideas[accountId][level]) stateData.ideas[accountId][level] = [];
  return stateData.ideas[accountId][level];
}

async function createAccount(event) {
  event.preventDefault();
  if (authBusy) return;

  const form = event.target;
  const values = new FormData(form);
  const name = String(values.get("name") || "").trim();
  const password = String(values.get("password") || "");
  const confirm = String(values.get("confirm") || "");

  if (state.accounts.length >= 2) return notify("Ya existen las dos cuentas locales permitidas.");
  if (name.length < 2 || name.length > 24) return notify("El nombre debe tener entre 2 y 24 caracteres.");
  if (state.accounts.some(account => account.name.toLowerCase() === name.toLowerCase())) {
    return notify("Ese nombre de usuario ya existe; elijan otro.");
  }
  if (password.length < 8) return notify("La contraseña debe tener al menos 8 caracteres.");
  if (password !== confirm) return notify("Las contraseñas no coinciden.");
  if (!values.get("adult")) return notify("Confirmen el acuerdo de seguridad para crear la cuenta.");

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

function addIdea(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const accountId = form.dataset.account;
  const values = new FormData(form);
  const text = String(values.get("text") || "").trim();
  const minutes = Number(values.get("minutes") || 0);

  if (!state.accounts.some(account => account.id === accountId)) {
    return notify("No se encontró la cuenta propietaria de este reto.");
  }
  if (!text || text.length > 240) return notify("Escriban un reto de hasta 240 caracteres.");
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 120) {
    return notify("El temporizador debe ser de 0 a 120 minutos.");
  }
  if (getAccountIdeas(state, accountId, state.level).length >= 10) {
    return notify("Cada persona tiene un máximo de 10 retos por nivel.");
  }

  const saved = updateState(nextState => {
    getAccountIdeas(nextState, accountId, nextState.level).push({
      id: createId("challenge"),
      text,
      minutes,
      restraint: values.has("restraint")
    });
  });
  if (saved) render();
}

function handleAction(button) {
  const action = button.dataset.action;

  if (action === "level") {
    if (!LEVELS.includes(button.dataset.level)) return notify("Nivel no reconocido.");
    if (updateState(nextState => { nextState.level = button.dataset.level; })) render();
    return;
  }

  if (action === "remove-idea") {
    const accountId = button.dataset.account;
    const index = Number(button.dataset.index);
    if (accountId !== currentAccountId) return notify("Solo la persona propietaria puede quitar este reto.");
    const ideas = getAccountIdeas(state, accountId, state.level);
    if (!Number.isInteger(index) || index < 0 || index >= ideas.length) return notify("No se encontró ese reto.");
    if (updateState(nextState => getAccountIdeas(nextState, accountId, nextState.level).splice(index, 1))) render();
    return;
  }

  if (action === "draw") {
    if (state.activeChallenge || state.paused) return notify("Terminen o pausen primero la ronda actual.");
    const ideas = state.accounts.flatMap(account => getAccountIdeas(state, account.id, state.level))
      .filter(idea => !state.restraint || !idea.restraint);
    if (!ideas.length) return notify("Añadan un reto para este nivel antes de sortear.");

    const idea = chooseRandom(ideas);
    const owner = state.accounts.find(account =>
      getAccountIdeas(state, account.id, state.level).some(item => item.id === idea.id)
    );
    if (updateState(nextState => {
      nextState.activeChallenge = {
        id: idea.id,
        text: idea.text,
        ownerName: owner ? owner.name : "Participante",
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
    render();
  }
}

app.addEventListener("submit", event => {
  const form = event.target;
  if (form.id === "create-account-form") void createAccount(event);
  else if (form.id === "login-form") void login(event);
  else if (form.matches("form[data-account]")) addIdea(event);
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
