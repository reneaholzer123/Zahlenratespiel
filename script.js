/* ==========================================================================
   Zahlen-Ratespiel – Spiellogik
   Läuft komplett im Browser; die Bestenliste liegt im localStorage.
   ========================================================================== */

(() => {
  "use strict";

  // ---------- Konfiguration ----------
  const MIN = 1;
  const MAX = 100;
  const MAX_HIGHSCORES = 10;
  const STORAGE_KEY = "zahlenratespiel.highscores.v1";
  const NAME_STORAGE_KEY = "zahlenratespiel.lastName";

  // ---------- DOM-Elemente ----------
  const $ = (id) => document.getElementById(id);
  const els = {
    guessForm: $("guess-form"),
    guessInput: $("guess-input"),
    guessBtn: $("guess-btn"),
    feedback: $("feedback"),
    attempts: $("attempts"),
    range: $("range"),
    timer: $("timer"),
    historyList: $("history-list"),
    restartBtn: $("restart-btn"),
    winPanel: $("win-panel"),
    winText: $("win-text"),
    nameForm: $("name-form"),
    nameInput: $("name-input"),
    nameHint: $("name-hint"),
    playAgainBtn: $("play-again-btn"),
    highscoreList: $("highscore-list"),
    resetHsBtn: $("reset-hs-btn"),
    confetti: $("confetti"),
  };

  // ---------- Spielzustand ----------
  const state = {
    secret: 0,
    attempts: 0,
    guesses: [], // { value, result: "low" | "high" | "correct" }
    low: MIN,
    high: MAX,
    finished: false,
    saved: false,
    startTime: null, // Start der Zeitmessung (beim ersten gültigen Tipp)
    endTime: null,
    timerId: null,
  };

  // ---------- Hilfsfunktionen ----------
  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  function formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function restartAnimation(el, className) {
    el.classList.remove(className);
    void el.offsetWidth; // Reflow erzwingen, damit die Animation erneut startet
    el.classList.add(className);
  }

  function setFeedback(message, type) {
    els.feedback.className = `feedback feedback-${type}`;
    els.feedback.innerHTML = message;
    restartAnimation(els.feedback, "animate");
  }

  function markInvalid() {
    restartAnimation(els.guessInput, "invalid");
  }

  // ---------- Timer ----------
  function startTimer() {
    state.startTime = Date.now();
    stopTimer();
    state.timerId = setInterval(updateTimer, 250);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function elapsedMs() {
    if (!state.startTime) return 0;
    return (state.endTime || Date.now()) - state.startTime;
  }

  function updateTimer() {
    els.timer.textContent = formatDuration(elapsedMs());
  }

  // ---------- Spielsteuerung ----------
  function newGame() {
    stopTimer();
    Object.assign(state, {
      secret: randomInt(MIN, MAX),
      attempts: 0,
      guesses: [],
      low: MIN,
      high: MAX,
      finished: false,
      saved: false,
      startTime: null,
      endTime: null,
    });

    els.guessInput.value = "";
    els.guessInput.disabled = false;
    els.guessBtn.disabled = false;
    els.guessInput.classList.remove("invalid");
    els.winPanel.hidden = true;
    els.nameHint.textContent = "";
    els.nameHint.classList.remove("ok");
    els.nameForm.hidden = false;

    updateStats();
    updateTimer();
    renderHistory();
    setFeedback(
      `Neue Runde! Ich habe mir eine Zahl zwischen ${MIN} und ${MAX} ausgedacht. Gib deinen Tipp ein und drücke <kbd>Enter</kbd>.`,
      "info"
    );
    els.guessInput.focus();
  }

  /**
   * Prüft die Eingabe und liefert entweder { value } oder { error }.
   */
  function validateGuess(raw) {
    const text = raw.trim();

    if (text === "") {
      return { error: "Hoppla, das Feld ist leer. Bitte gib eine Zahl ein. 🙂" };
    }
    if (!/^[+-]?\d+$/.test(text)) {
      return { error: `„${escapeHtml(text)}“ ist keine ganze Zahl. Bitte nur Ziffern von ${MIN} bis ${MAX} verwenden.` };
    }

    const value = Number(text);
    if (value < MIN || value > MAX) {
      return { error: `${value} liegt außerhalb des Spielbereichs. Bitte wähle eine Zahl zwischen ${MIN} und ${MAX}.` };
    }
    if (state.guesses.some((g) => g.value === value)) {
      return { error: `Die ${value} hast du schon probiert – versuch eine andere Zahl. (Zählt nicht als Versuch.)` };
    }
    return { value };
  }

  function handleGuess(event) {
    event.preventDefault();
    if (state.finished) return;

    const { value, error } = validateGuess(els.guessInput.value);
    if (error) {
      setFeedback(error, "error");
      markInvalid();
      els.guessInput.select();
      return;
    }

    if (state.attempts === 0) startTimer();
    state.attempts += 1;

    let result;
    if (value < state.secret) {
      result = "low";
      state.low = Math.max(state.low, value + 1);
      setFeedback(`⬆️ ${value} ist <strong>zu klein</strong>. Die gesuchte Zahl ist größer.`, "low");
    } else if (value > state.secret) {
      result = "high";
      state.high = Math.min(state.high, value - 1);
      setFeedback(`⬇️ ${value} ist <strong>zu groß</strong>. Die gesuchte Zahl ist kleiner.`, "high");
    } else {
      result = "correct";
    }

    state.guesses.push({ value, result });
    updateStats();
    renderHistory();

    els.guessInput.value = "";
    els.guessInput.classList.remove("invalid");

    if (result === "correct") {
      winGame();
    } else {
      els.guessInput.focus();
    }
  }

  function winGame() {
    state.finished = true;
    state.endTime = Date.now();
    stopTimer();
    updateTimer();
    els.range.textContent = `${state.secret}`;

    els.guessInput.disabled = true;
    els.guessBtn.disabled = true;

    const tries = state.attempts === 1 ? "einem einzigen Versuch" : `${state.attempts} Versuchen`;
    setFeedback(`🎯 Richtig! Die gesuchte Zahl war <strong>${state.secret}</strong>.`, "success");

    let praise = "";
    if (state.attempts === 1) praise = " Unglaublich – Volltreffer! 🤯";
    else if (state.attempts <= 5) praise = " Hervorragend! 🌟";
    else if (state.attempts <= 7) praise = " Sehr gut gemacht! 👏";
    else praise = " Geschafft! 💪";

    els.winText.textContent = `Du hast die Zahl ${state.secret} in ${tries} und ${formatDuration(
      elapsedMs()
    )} Minuten erraten.${praise}`;

    els.winPanel.hidden = false;
    els.nameInput.value = loadLastName();
    els.nameInput.focus();
    els.nameInput.select();

    launchConfetti();
  }

  // ---------- Anzeige ----------
  function updateStats() {
    els.attempts.textContent = state.attempts;
    restartAnimation(els.attempts, "bump");
    els.range.textContent = state.finished ? `${state.secret}` : `${state.low} – ${state.high}`;
  }

  function renderHistory() {
    els.historyList.innerHTML = "";

    if (state.guesses.length === 0) {
      const li = document.createElement("li");
      li.className = "history-empty";
      li.textContent = "Noch keine Tipps in dieser Runde.";
      els.historyList.appendChild(li);
      return;
    }

    const symbols = { low: "↑", high: "↓", correct: "✓" };
    const labels = { low: "zu klein", high: "zu groß", correct: "richtig" };

    state.guesses.forEach((g, index) => {
      const li = document.createElement("li");
      li.className = g.result;
      li.title = `Versuch ${index + 1}: ${g.value} – ${labels[g.result]}`;
      li.textContent = `${g.value} ${symbols[g.result]}`;
      els.historyList.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Bestenliste (localStorage) ----------
  /**
   * Sortierung:
   *   1. wenigste Versuche
   *   2. bei Gleichstand: schnellere Zeit
   *   3. bei weiterem Gleichstand: neuerer Eintrag zuerst
   */
  function compareScores(a, b) {
    return a.attempts - b.attempts || a.durationMs - b.durationMs || b.date - a.date;
  }

  function loadHighscores() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(data)) return [];
      return data
        .filter((e) => e && typeof e.name === "string" && Number.isFinite(e.attempts))
        .map((e) => ({
          id: e.id || `${e.date}-${Math.random()}`,
          name: e.name,
          attempts: e.attempts,
          durationMs: Number.isFinite(e.durationMs) ? e.durationMs : Number.MAX_SAFE_INTEGER,
          date: Number.isFinite(e.date) ? e.date : 0,
        }))
        .sort(compareScores)
        .slice(0, MAX_HIGHSCORES);
    } catch {
      return [];
    }
  }

  function saveHighscores(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function loadLastName() {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  }

  function saveLastName(name) {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      /* ignorieren */
    }
  }

  function renderHighscores(highlightId = null) {
    const list = loadHighscores();
    els.highscoreList.innerHTML = "";
    els.resetHsBtn.disabled = list.length === 0;

    if (list.length === 0) {
      const li = document.createElement("li");
      li.className = "hs-empty";
      li.textContent = "Noch keine Einträge. Sei die erste Person auf der Liste! 🚀";
      els.highscoreList.appendChild(li);
      return;
    }

    list.forEach((entry) => {
      const li = document.createElement("li");
      if (entry.id === highlightId) li.classList.add("new-entry");

      const nameEl = document.createElement("span");
      nameEl.className = "hs-name";
      nameEl.textContent = entry.name;

      const meta = document.createElement("span");
      meta.className = "hs-meta";
      meta.textContent = entry.date ? formatDate(entry.date) : "";
      nameEl.appendChild(meta);

      const scoreEl = document.createElement("span");
      scoreEl.className = "hs-score";
      scoreEl.textContent = `${entry.attempts} ${entry.attempts === 1 ? "Versuch" : "Versuche"}`;

      const time = document.createElement("small");
      time.textContent =
        entry.durationMs < Number.MAX_SAFE_INTEGER ? `⏱ ${formatDuration(entry.durationMs)}` : "";
      scoreEl.appendChild(time);

      li.append(nameEl, scoreEl);
      els.highscoreList.appendChild(li);
    });
  }

  function handleSaveName(event) {
    event.preventDefault();
    if (!state.finished || state.saved) return;

    const name = els.nameInput.value.trim().replace(/\s+/g, " ");
    els.nameHint.classList.remove("ok");

    if (name.length === 0) {
      els.nameHint.textContent = "Bitte gib einen Namen ein, damit wir dich eintragen können. 🙂";
      restartAnimation(els.nameInput, "invalid");
      els.nameInput.focus();
      return;
    }
    if (name.length > 20) {
      els.nameHint.textContent = "Der Name darf höchstens 20 Zeichen lang sein.";
      restartAnimation(els.nameInput, "invalid");
      return;
    }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      attempts: state.attempts,
      durationMs: elapsedMs(),
      date: Date.now(),
    };

    const list = loadHighscores();
    list.push(entry);
    list.sort(compareScores);
    const top = list.slice(0, MAX_HIGHSCORES);
    const madeIt = top.some((e) => e.id === entry.id);

    if (!saveHighscores(top)) {
      els.nameHint.textContent = "Speichern nicht möglich – dein Browser blockiert den lokalen Speicher.";
      return;
    }

    saveLastName(name);
    state.saved = true;
    els.nameInput.classList.remove("invalid");
    els.nameForm.hidden = true;
    els.winText.textContent += madeIt
      ? ` Du stehst jetzt auf Platz ${top.findIndex((e) => e.id === entry.id) + 1} der Bestenliste!`
      : " Für die Top 10 hat es diesmal leider nicht gereicht – probier es gleich noch einmal!";

    renderHighscores(madeIt ? entry.id : null);
    els.playAgainBtn.focus();
  }

  function handleResetHighscores() {
    if (!confirm("Möchtest du die Bestenliste wirklich unwiderruflich löschen?")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignorieren */
    }
    renderHighscores();
  }

  // ---------- Konfetti ----------
  function launchConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const colors = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6", "#a855f7"];
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < 90; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = `${2 + Math.random() * 2}s`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 200}px`);
      piece.style.setProperty("--rot", `${360 + Math.random() * 720}deg`);
      piece.addEventListener("animationend", () => piece.remove());
      fragment.appendChild(piece);
    }
    els.confetti.appendChild(fragment);
  }

  // ---------- Event-Listener ----------
  els.guessForm.addEventListener("submit", handleGuess);
  els.nameForm.addEventListener("submit", handleSaveName);
  els.restartBtn.addEventListener("click", newGame);
  els.playAgainBtn.addEventListener("click", newGame);
  els.resetHsBtn.addEventListener("click", handleResetHighscores);

  // Beim Tippen den Fehlerzustand entfernen
  els.guessInput.addEventListener("input", () => els.guessInput.classList.remove("invalid"));

  // ---------- Start ----------
  renderHighscores();
  newGame();
})();
