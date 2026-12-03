import { LEVELS, ROUNDS_TO_RELEASE } from "./constants.js";
import { getAvailableChallenges } from "./services/challenges.js";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderLobbyList(state, list, label) {
  const entries = Array.isArray(state[list]) ? state[list] : [];
  const article = list === "agreements" ? "un acuerdo" : "una regla";
  return `${entries.length
    ? `<ul class="lobby-entry-list">${entries.map((entry, index) => `<li>
        <span>${escapeHtml(entry)}</span>
        <button class="lobby-entry-remove" type="button" data-action="remove-lobby-entry" data-list="${list}" data-index="${index}" aria-label="Eliminar ${label} ${index + 1}">×</button>
      </li>`).join("")}</ul>`
    : ""}
    <form class="lobby-entry-form" data-lobby-list="${list}">
      <label class="visually-hidden" for="lobby-${list}">Añadir ${article}</label>
      <input id="lobby-${list}" name="entry" maxlength="200" required placeholder="Escribe ${article}...">
      <button class="button secondary small" type="submit">Agregar</button>
    </form>`;
}

const PROFILE_CHOICES = [


    { title: "Él", description: "Gato negro · macho", image: "cat-male-kimono-new.webp" },
  { title: "Ella", description: "Gata blanca · hembra", image: "cat-female-kimono-new.webp" }

];

function getProfileAccount(state, profileIndex) {
  return state.accounts.find((account, index) => {
    const assignedIndex = account.profileIndex === 0 || account.profileIndex === 1
      ? account.profileIndex
      : index;
    return assignedIndex === profileIndex;
  }) || null;
}

function renderProfileChoices(state, selectedProfileIndex) {
  return `<section class="profile-picker" aria-label="Perfiles">
    <div class="profile-choices">
      ${PROFILE_CHOICES.map((profile, index) => {
        const account = getProfileAccount(state, index);
        return `<button class="profile-choice${selectedProfileIndex === index ? " is-selected" : ""}" type="button" data-action="select-profile" data-profile-index="${index}" aria-pressed="${selectedProfileIndex === index}">
          <img src="${import.meta.env.BASE_URL}images/${profile.image}" alt="" width="320" height="400">
          <span class="profile-choice-title">${profile.title}</span>
          <span class="profile-choice-description">${profile.description}</span>
          ${account ? `<span class="profile-choice-account">${escapeHtml(account.name)}</span>` : ""}
        </button>`;
      }).join("")}
    </div>
  </section>`;
}

function renderProfileForm(state, authBusy, selectedProfileIndex) {
  if (selectedProfileIndex !== 0 && selectedProfileIndex !== 1) return "";

  const profile = PROFILE_CHOICES[selectedProfileIndex];
  const account = getProfileAccount(state, selectedProfileIndex);
  const formMarkup = account
    ? `<form id="login-form" class="stack profile-access-form">
        <input type="hidden" name="name" value="${escapeHtml(account.name)}">
        <label>Contraseña<input id="profile-password" name="password" type="password" autocomplete="current-password" required></label>
        <button class="button primary full-width" type="submit" ${authBusy ? "disabled" : ""}>Entrar</button>
      </form>`
    : state.accounts.length < 2
      ? `<form id="create-account-form" class="stack auth-form">
          <label>Nombre de usuario<input id="account-name" name="name" autocomplete="username" minlength="2" maxlength="24" required placeholder="Nombre de usuario"></label>
          <label>Contraseña única<span class="lobby-password-field"><input id="account-password" name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="Al menos 8 caracteres"><button class="lobby-password-toggle" type="button" data-action="toggle-password" data-target="account-password" aria-label="Mostrar contraseña" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg></button></span></label>
          <label>Repite la contraseña<span class="lobby-password-field"><input id="account-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" required placeholder="Repite la contraseña"><button class="lobby-password-toggle" type="button" data-action="toggle-password" data-target="account-confirm" aria-label="Mostrar contraseña" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg></button></span></label>
          <button class="button primary auth-submit" type="submit" ${authBusy ? "disabled" : ""}>Crear cuenta</button>
        </form>`
      : `<p class="notice">Ya hay dos perfiles registrados en este dispositivo.</p>`;

  return `<section class="card profile-form" aria-labelledby="profile-form-title">
    <header class="profile-form-heading">
      <h3 id="profile-form-title">${account ? `Entrar como ${profile.title.toLowerCase()}` : `Crear perfil para ${profile.title.toLowerCase()}`}</h3>
      <button class="button secondary small" type="button" data-action="clear-profile">Elegir otro gato</button>
    </header>
    ${formMarkup}
  </section>`;
}

function infoCornerMarkup() {
  return `<nav class="info-corner" aria-label="Información del juego">
    <details class="info-disclosure" name="game-info">
      <summary><span class="info-button-icon" aria-hidden="true">判</span>Reglas</summary>
      <div class="info-popover">
        <h3>Privacidad y acceso</h3>
        <p>No compartan una contraseña que ya usen en otros servicios. En modo local, la contraseña solo separa el acceso dentro de la interfaz: no cifra los retos ni impide que alguien con acceso a este perfil del navegador los lea. No hay sincronización entre dispositivos.</p>
      </div>
    </details>
    <details class="info-disclosure" name="game-info">
      <summary><span class="info-button-icon" aria-hidden="true">桜</span>Acuerdos</summary>
      <div class="info-popover">
        <h3>Acuerdos antes de jugar</h3>
        <ul><li>La secuencia normal de una restricción requiere cinco rondas completas.</li></ul>
      </div>
    </details>
  </nav>`;
}

export function renderAuth(state, authBusy, selectedProfileIndex) {
  return `<div class="auth-view">
    <section class="lobby-hero" aria-labelledby="lobby-title">
      <span class="lobby-spark" aria-hidden="true">✦</span>
      <h2 id="lobby-title">Un espacio hecho para nosotros</h2>
      <p class="lobby-copy">Un juego para descubrirnos juntos, desde las pequeñas sensaciones hasta el máximo placer.</p>
      <p class="lobby-private">Cada paso se elige en pareja.</p>
    </section>
    <div class="lobby-sections">
      <details class="lobby-section" name="lobby-sections" data-section="agreements">
        <summary>
          <span class="lobby-section-icon" aria-hidden="true">01</span>
          <span class="lobby-section-label"><strong>Acuerdos</strong></span>
          <span class="lobby-chevron" aria-hidden="true">+</span>
        </summary>
        <div class="lobby-content">${renderLobbyList(state, "agreements", "Acuerdo")}</div>
      </details>
      <details class="lobby-section" name="lobby-sections" data-section="rules">
        <summary>
          <span class="lobby-section-icon" aria-hidden="true">02</span>
          <span class="lobby-section-label"><strong>Reglas</strong></span>
          <span class="lobby-chevron" aria-hidden="true">+</span>
        </summary>
        <div class="lobby-content">${renderLobbyList(state, "rules", "Regla")}</div>
      </details>
    </div>
    ${renderProfileChoices(state, selectedProfileIndex)}
    ${renderProfileForm(state, authBusy, selectedProfileIndex)}
  </div>`;
}

function getAccountIdeas(state, account, level) {
  return (state.ideas[account.id] && state.ideas[account.id][level]) || [];
}

function formatSeconds(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function renderChallenge(state) {
  if (state.paused) {
    const remaining = state.accounts.filter(account => !state.resumeConsent.includes(account.id));
    return `<div class="drawn">
      <span class="eyebrow">Sesión pausada</span>
      <p class="drawn-text">Se canceló el reto activo y se liberó cualquier restricción registrada. No hay que reanudar si alguno no quiere.</p>
      ${remaining.length
        ? `<div class="consent-list"><p class="muted">Para reanudar sin un reto activo, cada persona confirma:</p>${remaining.map(account => `<button class="button secondary" type="button" data-action="resume" data-id="${escapeHtml(account.id)}">Soy ${escapeHtml(account.name)} y quiero reanudar</button>`).join("")}</div>`
        : `<p class="notice success">Ambos confirmaron. La sesión está lista para una nueva ronda.</p>`}
    </div>`;
  }

  if (state.activeChallenge) {
    const challenge = state.activeChallenge;
    const pending = state.accounts.filter(account => !challenge.accepted.includes(account.id));
    const isStarted = challenge.started;
    const turn = state.accounts[state.turnIndex % state.accounts.length];
    const challengeLevel = LEVELS.includes(challenge.level)
      ? challenge.level
      : LEVELS.find(level => state.accounts.some(account =>
        getAccountIdeas(state, account, level).some(idea => idea.id === challenge.id)
      )) || "Bajo";
    return `<div class="drawn">
      <span class="eyebrow">${isStarted ? "Reto en curso" : "Propuesta al azar"}</span>
      <p class="drawn-text">${escapeHtml(challenge.text)}</p>
      <div class="idea-meta">
        <span class="badge level-badge level-${challengeLevel.toLowerCase()}">Nivel ${escapeHtml(challengeLevel)}</span>
        <span class="badge">Propuesto por ${escapeHtml(challenge.ownerName)}</span>
        <span class="badge">Turno de ${escapeHtml(turn.name)}</span>
      </div>
      ${challenge.minutes ? `<p class="muted">Duración propuesta: ${challenge.minutes} minutos.</p>` : ""}
      ${challenge.restraint ? `<p class="notice">La secuencia normal requiere cinco rondas completas. Pausar o liberar la restricción detiene la secuencia de inmediato.</p>` : ""}
      ${!isStarted
        ? `<div class="consent-list">
            <p class="muted">Cada persona confirma por separado. El reto empieza después de las dos confirmaciones.</p>
            ${pending.map(account => `<button class="button secondary" type="button" data-action="accept" data-id="${escapeHtml(account.id)}">Yo, ${escapeHtml(account.name)}, acepto este reto</button>`).join("")}
          </div>`
        : `<div class="timer" aria-live="off">${challenge.minutes ? formatSeconds(challenge.remainingSeconds) : "A su ritmo"}</div>
          ${challenge.minutes && challenge.remainingSeconds > 0 ? `<p class="muted text-center">El tiempo restante es orientativo; cualquiera puede pausar o salir en cualquier momento.</p>` : ""}
          <button class="button primary full-width" type="button" data-action="complete" ${challenge.minutes && challenge.remainingSeconds > 0 ? "disabled" : ""}>Completar ronda de común acuerdo</button>`}
    </div>`;
  }

  const ideas = getAvailableChallenges(state);
  const emptyMessage = state.restraint
    ? "No hay retos disponibles para esta ronda."
    : "No hay retos cargados para sortear.";

  return `<div class="draw-idle">
    <span class="eyebrow">Mazo de retos mezclados</span>
    <div class="wheel" aria-hidden="true">✦</div>
    <p class="muted text-center">${ideas.length} cartas · niveles Bajo, Medio y Alto</p>
    ${ideas.length
      ? `<button class="button primary full-width" type="button" data-action="draw">Revelar la carta</button>`
      : `<div class="empty">${emptyMessage}</div>`}
    
  </div>`;
}

function renderTurnCats(state) {
  const players = [getProfileAccount(state, 0), getProfileAccount(state, 1)];
  const activePlayer = state.accounts[state.turnIndex % state.accounts.length];

  return `<div class="turn-cats" role="group" aria-label="Turno de los participantes">
    ${players.map((player, index) => {
      const active = player && player.id === activePlayer.id;

            const avatar = index === 0 ? "cat-male-kimono-new.webp" : "cat-female-kimono-new.webp";

      const role = index === 0 ? "Gato macho" : "Gata hembra";
      const name = player ? escapeHtml(player.name) : "Perfil pendiente";
      const status = player ? active ? "Gira ahora" : "Siguiente turno" : "Esperando su perfil";
      return `<div class="turn-cat${active ? " is-active" : ""}"${active ? ' aria-current="true"' : ""}>
        <div class="turn-cat-art">
          <img src="${import.meta.env.BASE_URL}images/${avatar}" alt="${role} con kimono japonés" width="160" height="180">
        </div>
        <div class="turn-cat-info">
          <span class="turn-cat-role">${role}</span>
          <strong>${name}</strong>
          <span class="turn-cat-status">${status}</span>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

export function renderGame(state, account) {
  const turn = state.accounts[state.turnIndex % state.accounts.length];
  const available = getAvailableChallenges(state).length;
  const hasVisibleCard = Boolean(state.activeChallenge || state.paused);
  const restraintPanel = state.restraint
    ? `<div class="release-state"><strong>Secuencia normal · ${state.restraint.rounds}/${ROUNDS_TO_RELEASE} rondas</strong><br>Quedan ${Math.max(0, ROUNDS_TO_RELEASE - state.restraint.rounds)} rondas para completarla. La liberación de emergencia permanece disponible.</div>
       <button class="button danger full-width" type="button" data-action="release">Liberación de emergencia</button>`
    : `<p class="muted">No hay ninguna restricción activa.</p>`;

  return `<div class="game-view">
    ${infoCornerMarkup()}
    <div class="app-head">
    <div><p class="eyebrow">Hola, ${escapeHtml(account.name)}</p><h2>Elijan el ritmo juntos</h2></div>
    <div class="actions">
      <button class="button secondary" type="button" data-action="logout">Cerrar sesión</button>
    </div>
    </div>
  <section class="game-panel">
    ${renderTurnCats(state)}
    <div class="turn-banner"><strong>Turno de ${escapeHtml(turn.name)}</strong><span class="count">${available} cartas</span></div>
    <header class="challenge-heading">
      <p class="eyebrow">La baraja de ustedes</p>
      <h3>Una carta por turno</h3>
      <p class="muted">Cada sorteo mezcla los tres niveles; el sello de la carta indica cuál salió.</p>
    </header>
    <div class="challenge-stage ${hasVisibleCard ? "has-card" : "is-deck"}">
      ${renderChallenge(state)}
    </div>
    <section class="rules safety-panel" aria-label="Estado de seguridad">
      <h3>Seguridad y liberación</h3>
      ${restraintPanel}
      <p class="footer-note">Si algo incomoda, pausen y hablen. No es necesario explicar ni completar un reto.</p>
    </section>
  </section>
  <p class="footer-note">Sesión local: el contenido de los retos se guarda en el almacenamiento del navegador de este dispositivo. Borrar los datos del navegador puede eliminarlo.</p>
  </div>`;
}

export function renderFatal(message) {
  return `<section class="card auth-card"><p class="eyebrow">No se pudo abrir la app</p><h2>Datos locales no disponibles</h2><p class="muted">${escapeHtml(message)}</p><p class="muted">No se borró ni reinició ningún dato. Revisa el almacenamiento del navegador o consulta docs/handbook/README.md.</p></section>`;
}
