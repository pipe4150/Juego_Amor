import { LEVELS, STORAGE_KEY } from "../constants.js";
import { STARTER_CHALLENGES } from "../data/starter-challenges.js";

const STARTER_CHALLENGES_VERSION = 3;

export function createInitialState() {
  return {
    accounts: [],
    ideas: {},
    agreements: [],
    rules: [],
    level: "Bajo",
    turnIndex: 0,
    activeChallenge: null,
    restraint: null,
    paused: false,
    resumeConsent: [],
    starterChallengesVersion: 0
  };
}

function seedFirstAccount(state, accountId) {
  if (!state.ideas[accountId]) state.ideas[accountId] = {};
  for (const level of LEVELS) {
    if (!state.ideas[accountId][level]) state.ideas[accountId][level] = [];
    state.ideas[accountId][level] = STARTER_CHALLENGES[level].map((challenge, index) => ({
      ...challenge,
      id: `starter-${level.toLowerCase()}-${index + 1}`
    }));
  }
  state.starterChallengesVersion = STARTER_CHALLENGES_VERSION;
}

function updateSavedStarterChallenges(state, accountId) {
  const starterPrefixes = {
    Bajo: ["starter-low-", "starter-bajo-"],
    Medio: ["starter-medium-", "starter-medio-"],
    Alto: ["starter-high-", "starter-alto-"]
  };

  for (const [level, prefixes] of Object.entries(starterPrefixes)) {
    const ideas = state.ideas[accountId][level] || [];
    for (const idea of ideas) {
      if (typeof idea.id !== "string") continue;
      const prefix = prefixes.find(value => idea.id.startsWith(value));
      if (!prefix) continue;

      const index = Number(idea.id.slice(prefix.length)) - 1;
      const replacement = STARTER_CHALLENGES[level][index];
      if (!replacement) continue;

      idea.text = replacement.text;
      idea.minutes = replacement.minutes;
      if (replacement.restraint) idea.restraint = true;
      else delete idea.restraint;
    }
  }
}

export function loadState() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return createInitialState();

  const parsed = JSON.parse(saved);
  if (!parsed || !Array.isArray(parsed.accounts) || parsed.accounts.length > 2) {
    throw new Error("Los datos guardados no tienen un formato válido.");
  }

  const state = { ...createInitialState(), ...parsed };
  let migrated = false;
  if (state.accounts.length && state.starterChallengesVersion < 1) {
    const firstAccount = state.accounts[0];
    if (!state.ideas[firstAccount.id]) state.ideas[firstAccount.id] = {};

    for (const level of LEVELS) {
      const existing = state.ideas[firstAccount.id][level] || [];
      const remainingSlots = Math.max(0, 10 - existing.length);
      state.ideas[firstAccount.id][level] = [
        ...existing,
        ...(STARTER_CHALLENGES[level] || []).slice(0, remainingSlots).map((challenge, index) => ({
          ...challenge,
          id: `starter-${level.toLowerCase()}-${existing.length + index + 1}`
        }))
      ];
    }

    state.starterChallengesVersion = 1;
    migrated = true;
  }

  if (state.accounts.length && state.starterChallengesVersion < STARTER_CHALLENGES_VERSION) {
    const firstAccount = state.accounts[0];
    if (!state.ideas[firstAccount.id]) state.ideas[firstAccount.id] = {};
    updateSavedStarterChallenges(state, firstAccount.id);
    const highIdeas = state.ideas[firstAccount.id].Alto || [];
    const existingHighStarterIds = new Set(highIdeas.map(idea => idea.id));
    const missingHighChallenges = STARTER_CHALLENGES.Alto
      .map((challenge, index) => ({ ...challenge, id: `starter-alto-${index + 1}` }))
      .filter(challenge => !existingHighStarterIds.has(challenge.id))
      .slice(0, Math.max(0, 10 - highIdeas.length));
    state.ideas[firstAccount.id].Alto = [...highIdeas, ...missingHighChallenges];
    state.starterChallengesVersion = STARTER_CHALLENGES_VERSION;
    migrated = true;
  }

  if (migrated) {
    saveState(state);
  }

  return state;
}

export function saveState(state) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function addStarterChallenges(state, accountId) {
  seedFirstAccount(state, accountId);
}

export function createId(prefix = "item") {
  const bytes = window.crypto.getRandomValues(new Uint8Array(8));
  const suffix = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${Date.now()}-${suffix}`;
}

export function createSalt() {
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function derivePasswordDigest(password, salt) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Web Crypto no está disponible. Ejecuta la app en localhost o HTTPS.");
  }

  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBytes = Uint8Array.from(
    salt.match(/.{2}/g),
    byte => Number.parseInt(byte, 16)
  );
  const bits = await window.crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: saltBytes,
    iterations: 210000,
    hash: "SHA-256"
  }, keyMaterial, 256);

  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function chooseRandom(items) {
  const random = new Uint32Array(1);
  window.crypto.getRandomValues(random);
  return items[Math.floor((random[0] / 4294967296) * items.length)];
}
