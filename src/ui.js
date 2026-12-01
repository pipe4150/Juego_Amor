import { LEVELS, ROUNDS_TO_RELEASE } from "./constants.js";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function rulesMarkup() {
  return `<section class="rules" aria-labelledby="rules-title">
    <h3 id="rules-title">Acuerdos antes de jugar</h3>
    <ul>
      
      
      
      <li>La secuencia normal de una restricción requiere cinco rondas completas.</li>
      
    </ul>
  </section>`;
}

export function renderAuth(state, authBusy) {
  const hasAccounts = state.accounts.length > 0;
  const full = state.accounts.length >= 2;
  const options = state.accounts.map(account =>
    `<option value="${escapeHtml(account.name)}">${escapeHtml(account.name)}</option>`
  ).join("");

  return `<section class="card auth-card">
    <p class="eyebrow">${hasAccounts ? "Acceso en este dispositivo" : "Configuren su espacio"}</p>
    <h2>${full ? "Entrar al juego" : hasAccounts ? "Crear la segunda cuenta o entrar" : "Crear la primera cuenta"}</h2>
    <p class="muted">${hasAccounts
      ? "Cada persona utiliza su propio nombre y contraseña. La app permite un máximo de dos cuentas locales."
      : "Creen una cuenta para cada persona. La app almacena un verificador derivado de la contraseña con una sal, no la contraseña en texto legible."}</p>
    <div class="notice">No compartan una contraseña que ya usen en otros servicios. En modo local, la contraseña solo separa el acceso dentro de la interfaz: no cifra los retos ni impide que alguien con acceso a este perfil del navegador los lea. No hay sincronización entre dispositivos.</div>
    ${!full ? `<form id="create-account-form" class="stack">
      <label>Nombre de usuario<input name="name" autocomplete="username" minlength="2" maxlength="24" required placeholder="Por ejemplo, Alex"></label>
      <label>Contraseña única<input name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="Al menos 8 caracteres"></label>
      <label>Repite la contraseña<input name="confirm" type="password" autocomplete="new-password" minlength="8" required></label>
      <label class="check-row"><input name="adult" type="checkbox" required><span>Confirmo que ambos somos adultos y que jugaremos solo con consentimiento mutuo, pausa y liberación inmediata.</span></label>
      <button class="button primary" type="submit" ${authBusy ? "disabled" : ""}>${hasAccounts ? "Crear segunda cuenta" : "Crear cuenta"}</button>
    </form>` : ""}
    ${hasAccounts ? `<form id="login-form" class="stack login-form">
      <label>Cuenta<select name="name" autocomplete="username" required>${options}</select></label>
      <label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="button ${full ? "primary" : "secondary"}" type="submit" ${authBusy ? "disabled" : ""}>Entrar</button>
    </form>` : ""}
    ${rulesMarkup()}
  </section>`;
}

function getAccountIdeas(state, account, level) {
  return (state.ideas[account.id] && state.ideas[account.id][level]) || [];
}

function renderIdeaList(state, account, level) {
  const ideas = getAccountIdeas(state, account, level);
  const renderedIdeas = ideas.map((idea, index) => `<li class="idea-item">
    <div class="idea-text">
      <span>${escapeHtml(idea.text)}</span>
      <div class="idea-meta">
        <span class="badge">${escapeHtml(account.name)}</span>
        ${idea.minutes ? `<span class="badge">${idea.minutes} min</span>` : ""}
        ${idea.restraint ? `<span class="badge">Marcador de 5 rondas</span>` : ""}
      </div>
    </div>
    <button class="button secondary small" type="button" data-action="remove-idea" data-account="${escapeHtml(account.id)}" data-index="${index}" aria-label="Eliminar reto de ${escapeHtml(account.name)}">Quitar</button>
  </li>`).join("") + Array.from({ length: 10 - ideas.length }, (_, index) =>
    `<li class="idea-slot">Espacio reservado · reto ${ideas.length + index + 1} de 10</li>`
  ).join("");

  return `<section class="participant-ideas">
    <div class="turn-banner"><strong>${escapeHtml(account.name)}</strong><span class="count">${ideas.length} / 10 retos</span></div>
    <ul class="idea-list">${renderedIdeas}</ul>
    ${ideas.length < 10 ? `<form class="idea-form stack" data-account="${escapeHtml(account.id)}">
      <h3>Añadir un reto</h3>
      <div class="idea-form-grid">
        <label class="wide">Reto, con palabras de ustedes<textarea name="text" rows="3" maxlength="240" required placeholder="Escriban una idea que ambos estarían dispuestos a aceptar"></textarea></label>
        <label>Temporizador (min)<input name="minutes" type="number" min="0" max="120" value="0" inputmode="numeric"><span class="muted">0 = sin reloj</span></label>
        <label class="check-row align-end"><input name="restraint" type="checkbox"><span>Usa marcador de restricción y cinco rondas</span></label>
      </div>
      <button class="button primary" type="submit">Guardar reto (${ideas.length + 1}/10)</button>
    </form>` : `<div class="empty">Límite alcanzado: cada persona puede guardar 10 retos por nivel.</div>`}
  </section>`;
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
    return `<div class="drawn">
      <span class="eyebrow">${isStarted ? "Reto en curso" : "Propuesta al azar"}</span>
      <p class="drawn-text">${escapeHtml(challenge.text)}</p>
      <div class="idea-meta"><span class="badge">Propuesto por ${escapeHtml(challenge.ownerName)}</span><span class="badge">Turno de ${escapeHtml(turn.name)}</span></div>
      ${challenge.minutes ? `<p class="muted">Duración propuesta: ${challenge.minutes} minutos.</p>` : ""}
      ${challenge.restraint ? `<p class="notice">La secuencia normal requiere cinco rondas completas. Pausar o liberar la restricción detiene la secuencia de inmediato.</p>` : ""}
      ${!isStarted
        ? `<div class="consent-list"><p class="muted">Cada persona confirma por separado. El reto empieza después de las dos confirmaciones; «Pausar / salir» permanece disponible.</p>${pending.map(account => `<button class="button secondary" type="button" data-action="accept" data-id="${escapeHtml(account.id)}">Yo, ${escapeHtml(account.name)}, acepto este reto</button>`).join("")}</div>`
        : `<div class="timer" aria-live="off">${challenge.minutes ? formatSeconds(challenge.remainingSeconds) : "A su ritmo"}</div>
          ${challenge.minutes && challenge.remainingSeconds > 0 ? `<p class="muted text-center">El tiempo restante es orientativo; cualquiera puede pausar o salir en cualquier momento.</p>` : ""}
          <button class="button primary full-width" type="button" data-action="complete" ${challenge.minutes && challenge.remainingSeconds > 0 ? "disabled" : ""}>Completar ronda de común acuerdo</button>`}
    </div>`;
  }

  const ideas = state.accounts.flatMap(account => getAccountIdeas(state, account, state.level))
    .filter(idea => !state.restraint || !idea.restraint);
  const emptyMessage = state.restraint
    ? "No hay ideas sin marcador de restricción para esta ronda. Liberen ahora o añadan ideas sin restricción."
    : "Para sortear, agreguen primero algunas ideas en este nivel. Solo se sortea entre las ideas guardadas por ambas personas.";

  return `<div class="wheel" aria-hidden="true">✦</div>
    <p class="muted text-center">Turno de <strong>${escapeHtml(state.accounts[state.turnIndex % state.accounts.length].name)}</strong> · ${ideas.length} retos disponibles en ${escapeHtml(state.level.toLowerCase())}</p>
    ${ideas.length
      ? `<button class="button primary full-width" type="button" data-action="draw">Girar y proponer un reto</button>`
      : `<div class="empty">${emptyMessage}</div>`}
    <p class="footer-note">La ruleta propone en orden de turnos. El reto comienza cuando ambas personas lo confirman; «Pausar / salir» permanece disponible durante toda la ronda.</p>`;
}

function renderTurnCats(state) {
  const players = [state.accounts[0] || null, state.accounts[1] || null];
  const activePlayer = state.accounts[state.turnIndex % state.accounts.length];

  return `<div class="turn-cats" role="group" aria-label="Turno de los participantes">
    ${players.map((player, index) => {
      const active = player && player.id === activePlayer.id;
      const avatar = index === 0 ? "cat-male-kimono.svg" : "cat-female-kimono.svg";
      const role = index === 0 ? "Gato macho" : "Gata hembra";
      const name = player ? escapeHtml(player.name) : "Perfil pendiente";
      const status = player ? active ? "Gira ahora" : "Siguiente turno" : "Esperando su perfil";
      return `<div class="turn-cat${active ? " is-active" : ""}"${active ? ' aria-current="true"' : ""}>
        <div class="turn-cat-art">
          <img src="/images/${avatar}" alt="${role} con kimono japonés" width="160" height="180">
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
  const available = state.accounts.flatMap(person => getAccountIdeas(state, person, state.level))
    .filter(idea => !state.restraint || !idea.restraint).length;
  const restraintPanel = state.restraint
    ? `<div class="release-state"><strong>Secuencia normal · ${state.restraint.rounds}/${ROUNDS_TO_RELEASE} rondas</strong><br>Quedan ${Math.max(0, ROUNDS_TO_RELEASE - state.restraint.rounds)} rondas para completarla. La liberación de emergencia permanece disponible.</div>
       <button class="button danger full-width" type="button" data-action="release">Liberación de emergencia</button>`
    : `<p class="muted">No hay ninguna restricción activa.</p>`;

  return `<div class="app-head">
    <div><p class="eyebrow">Hola, ${escapeHtml(account.name)}</p><h2>Elijan el ritmo juntos</h2></div>
    <div class="actions">
      <button class="button danger" type="button" data-action="pause">Pausar / salir</button>
      <button class="button secondary" type="button" data-action="logout">Cerrar sesión</button>
    </div>
  </div>
  <div class="tabs" role="tablist" aria-label="Nivel de intensidad">
    ${LEVELS.map(level => `<button class="tab" type="button" role="tab" aria-selected="${state.level === level}" data-action="level" data-level="${level}">${level}</button>`).join("")}
  </div>
  <div class="dashboard">
    <section class="card panel">
      <p class="eyebrow">Retos del nivel ${escapeHtml(state.level.toLowerCase())}</p>
      <h3>Hasta 10 retos por persona</h3>
      <p class="muted">Hay espacio para 10 retos por persona en cada nivel: 20 en Bajo, 20 en Medio y 20 en Alto. Total reservado: 60. Las primeras propuestas se cargan en la primera cuenta; la segunda cuenta y el nivel alto quedan disponibles para completar. Ningún reto empieza sin el sí explícito de ambos.</p>
      ${state.accounts.map(person => renderIdeaList(state, person, state.level)).join('<div class="section-spacer"></div>')}
    </section>
    <aside class="card panel game-panel">
      ${renderTurnCats(state)}
      <div class="turn-banner"><strong>Turno de ${escapeHtml(turn.name)}</strong><span class="count">${available} disponibles</span></div>
      <h3>La ruleta de ustedes</h3>
      ${renderChallenge(state)}
      <section class="rules safety-panel" aria-label="Estado de seguridad">
        <h3>Seguridad y liberación</h3>
        ${restraintPanel}
        <p class="footer-note">Si algo incomoda, pausen y hablen. No es necesario explicar ni completar un reto.</p>
      </section>
    </aside>
  </div>
  ${rulesMarkup()}
  <p class="footer-note">Sesión local: el contenido de los retos se guarda en el almacenamiento del navegador de este dispositivo. Borrar los datos del navegador puede eliminarlo.</p>`;
}

export function renderFatal(message) {
  return `<section class="card auth-card"><p class="eyebrow">No se pudo abrir la app</p><h2>Datos locales no disponibles</h2><p class="muted">${escapeHtml(message)}</p><p class="muted">No se borró ni reinició ningún dato. Revisa el almacenamiento del navegador o consulta docs/handbook/README.md.</p></section>`;
}
