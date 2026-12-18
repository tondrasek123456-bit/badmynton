import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const COLLECTION_NAME = "badminton_matches";

const els = {
  addBtn: document.getElementById("badminton-add-btn"),
  authHint: document.getElementById("badminton-auth-hint"),
  authHintBtn: document.getElementById("badminton-login-link"),
  statusBanner: document.getElementById("badminton-status-banner"),
  statsGrid: document.getElementById("badminton-stats-grid"),
  filtersBar: document.getElementById("badminton-filters"),
  searchInput: document.getElementById("badminton-search"),
  matchesList: document.getElementById("badminton-matches-list"),
  emptyState: document.getElementById("badminton-empty"),
  modal: document.getElementById("match-modal"),
  modalClose: document.getElementById("match-modal-close"),
  modalTitle: document.getElementById("match-modal-title"),
  form: document.getElementById("match-form"),
  dateInput: document.getElementById("match-date"),
  formatSelect: document.getElementById("match-format"),
  partnerGroup: document.getElementById("match-partner-group"),
  partnerInput: document.getElementById("match-partner"),
  opponentInput: document.getElementById("match-opponent"),
  locationInput: document.getElementById("match-location"),
  noteInput: document.getElementById("match-note"),
  setInputs: [
    {
      me: document.getElementById("set1-me"),
      opp: document.getElementById("set1-opp"),
    },
    {
      me: document.getElementById("set2-me"),
      opp: document.getElementById("set2-opp"),
    },
    {
      me: document.getElementById("set3-me"),
      opp: document.getElementById("set3-opp"),
    },
  ],
  livePreview: document.getElementById("match-live-preview"),
  feedback: document.getElementById("match-feedback"),
  submitBtn: document.getElementById("match-submit-btn"),
};

let currentUser = null;
let allMatches = [];
let activeFilter = "all";
let searchTerm = "";
let editingMatchId = null;
let lastFocusedEl = null;

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatCzechDate(isoDate) {
  const parsed = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(parsed.getTime())) return isoDate || "—";
  return new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof text === "string") el.textContent = text;
  return el;
}

function readSetsFromForm() {
  const sets = [];
  els.setInputs.forEach((pair) => {
    if (!pair.me || !pair.opp) return;
    const rawMe = pair.me.value.trim();
    const rawOpp = pair.opp.value.trim();
    if (rawMe === "" && rawOpp === "") return;
    const me = Number(rawMe);
    const opp = Number(rawOpp);
    if (
      Number.isInteger(me) &&
      Number.isInteger(opp) &&
      me >= 0 &&
      opp >= 0
    ) {
      sets.push({ me, opp });
    } else {
      sets.push({ invalid: true });
    }
  });
  return sets;
}

function summarizeSets(sets) {
  let setsMe = 0;
  let setsOpp = 0;
  let pointsMe = 0;
  let pointsOpp = 0;

  sets.forEach((s) => {
    pointsMe += s.me;
    pointsOpp += s.opp;
    if (s.me > s.opp) setsMe += 1;
    else if (s.opp > s.me) setsOpp += 1;
  });

  let result = "draw";
  if (setsMe > setsOpp) result = "win";
  else if (setsOpp > setsMe) result = "loss";
  else if (pointsMe > pointsOpp) result = "win";
  else if (pointsOpp > pointsMe) result = "loss";

  return { setsMe, setsOpp, pointsMe, pointsOpp, result };
}

function updateLivePreview() {
  if (!els.livePreview) return;
  const sets = readSetsFromForm();
  if (sets.length === 0) {
    els.livePreview.textContent = "Vyplň skóre alespoň 1. setu (např. 21 : 15).";
    return;
  }
  if (sets.some((s) => s.invalid)) {
    els.livePreview.textContent = "U vyplněného setu zadej obě nezáporná celá čísla.";
    return;
  }
  const summary = summarizeSets(sets);
  const label =
    summary.result === "win"
      ? "Výhra"
      : summary.result === "loss"
      ? "Prohra"
      : "Remíza";
  els.livePreview.textContent = `${label} ${summary.setsMe}:${summary.setsOpp} (${summary.pointsMe}:${summary.pointsOpp} na míče)`;
}

function setBanner(htmlText, isError = false) {
  if (!els.statusBanner) return;
  if (!htmlText) {
    els.statusBanner.setAttribute("hidden", "");
    els.statusBanner.replaceChildren();
    return;
  }
  els.statusBanner.classList.toggle("is-error", isError);
  els.statusBanner.innerHTML = htmlText;
  els.statusBanner.removeAttribute("hidden");
}

function setMatchFeedback(message) {
  if (!els.feedback) return;
  if (!message) {
    els.feedback.textContent = "";
    els.feedback.setAttribute("hidden", "");
    return;
  }
  els.feedback.textContent = message;
  els.feedback.removeAttribute("hidden");
}

function togglePartnerField() {
  if (!els.formatSelect || !els.partnerGroup) return;
  if (els.formatSelect.value === "doubles") {
    els.partnerGroup.removeAttribute("hidden");
  } else {
    els.partnerGroup.setAttribute("hidden", "");
  }
}

function openMatchModal(match = null) {
  if (!els.modal || !els.form) return;
  lastFocusedEl = document.activeElement;
  editingMatchId = match ? match.id : null;
  setMatchFeedback("");
  els.form.reset();

  if (match) {
    if (els.modalTitle) els.modalTitle.textContent = "Upravit zápas";
    if (els.submitBtn) els.submitBtn.textContent = "Uložit změny";
    if (els.dateInput) els.dateInput.value = match.date || getTodayIso();
    if (els.formatSelect) els.formatSelect.value = match.format || "singles";
    if (els.partnerInput) els.partnerInput.value = match.partner || "";
    if (els.opponentInput) els.opponentInput.value = match.opponent || "";
    if (els.locationInput) els.locationInput.value = match.location || "";
    if (els.noteInput) els.noteInput.value = match.note || "";
    const sets = Array.isArray(match.sets) ? match.sets : [];
    els.setInputs.forEach((pair, idx) => {
      if (sets[idx]) {
        pair.me.value = String(sets[idx].me);
        pair.opp.value = String(sets[idx].opp);
      }
    });
  } else {
    if (els.modalTitle) els.modalTitle.textContent = "Přidat zápas";
    if (els.submitBtn) els.submitBtn.textContent = "Uložit zápas";
    if (els.dateInput) els.dateInput.value = getTodayIso();
    if (els.formatSelect) els.formatSelect.value = "singles";
  }

  togglePartnerField();
  updateLivePreview();
  els.modal.removeAttribute("hidden");
  document.body.style.overflow = "hidden";
  if (els.opponentInput) els.opponentInput.focus();
}

function closeMatchModal() {
  if (!els.modal || els.modal.hasAttribute("hidden")) return;
  els.modal.setAttribute("hidden", "");
  document.body.style.overflow = "";
  editingMatchId = null;
  setMatchFeedback("");
  if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
    lastFocusedEl.focus();
  }
}

function computeStats(matches) {
  const total = matches.length;
  let wins = 0;
  let losses = 0;
  let singles = 0;
  let doubles = 0;
  let setsMe = 0;
  let setsOpp = 0;
  let pointsMe = 0;
  let pointsOpp = 0;

  const currentMonthPrefix = getTodayIso().slice(0, 7);
  const monthDays = new Set();
  const allDays = new Set();

  matches.forEach((m) => {
    if (m.result === "win") wins += 1;
    else if (m.result === "loss") losses += 1;

    if (m.format === "doubles") doubles += 1;
    else singles += 1;

    setsMe += Number(m.setsMe) || 0;
    setsOpp += Number(m.setsOpp) || 0;
    pointsMe += Number(m.pointsMe) || 0;
    pointsOpp += Number(m.pointsOpp) || 0;

    if (m.date) {
      allDays.add(m.date);
      if (m.date.startsWith(currentMonthPrefix)) {
        monthDays.add(m.date);
      }
    }
  });

  const decided = wins + losses;
  const winRate = decided > 0 ? Math.round((wins / decided) * 100) : 0;

  let streak = 0;
  for (const m of matches) {
    if (m.result === "win") streak += 1;
    else break;
  }

  return {
    total,
    wins,
    losses,
    singles,
    doubles,
    setsMe,
    setsOpp,
    pointsMe,
    pointsOpp,
    winRate,
    monthSessions: monthDays.size,
    totalSessions: allDays.size,
    streak,
  };
}

function renderStats() {
  if (!els.statsGrid) return;
  const s = computeStats(allMatches);

  const cards = [
    {
      label: "Odehráno zápasů",
      value: String(s.total),
      sub: `${s.singles}× dvouhra · ${s.doubles}× čtyřhra`,
    },
    {
      label: "Výhry : Prohry",
      value: `${s.wins} : ${s.losses}`,
      sub: `Úspěšnost ${s.winRate} %`,
    },
    {
      label: "Sety (a míče)",
      value: `${s.setsMe} : ${s.setsOpp}`,
      sub: `Míče ${s.pointsMe} : ${s.pointsOpp}`,
    },
    {
      label: "Docházka na kurt",
      value: `${s.monthSessions}× měsíc`,
      sub:
        s.streak > 0
          ? `Série výher: ${s.streak} · Celkem ${s.totalSessions} dnů`
          : `Celkem ${s.totalSessions} hracích dnů`,
    },
  ];

  els.statsGrid.replaceChildren();
  cards.forEach((item) => {
    const card = createEl("article", "stat-card");
    card.appendChild(createEl("span", "stat-label", item.label));
    card.appendChild(createEl("strong", "stat-value", item.value));
    card.appendChild(createEl("span", "stat-sub", item.sub));
    els.statsGrid.appendChild(card);
  });
}

function renderFilters() {
  if (!els.filtersBar) return;
  const options = [
    { id: "all", label: "Vše" },
    { id: "win", label: "Výhry" },
    { id: "loss", label: "Prohry" },
    { id: "singles", label: "Dvouhra" },
    { id: "doubles", label: "Čtyřhra" },
  ];

  els.filtersBar.replaceChildren();
  options.forEach((opt) => {
    const btn = createEl(
      "button",
      "filter-pill" + (activeFilter === opt.id ? " is-active" : ""),
      opt.label
    );
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(activeFilter === opt.id));
    btn.addEventListener("click", () => {
      activeFilter = opt.id;
      renderFilters();
      renderMatches();
    });
    els.filtersBar.appendChild(btn);
  });
}

function renderMatches() {
  if (!els.matchesList || !els.emptyState) return;

  const q = searchTerm.trim().toLowerCase();
  const filtered = allMatches.filter((m) => {
    if (activeFilter === "win" && m.result !== "win") return false;
    if (activeFilter === "loss" && m.result !== "loss") return false;
    if (activeFilter === "singles" && m.format !== "singles") return false;
    if (activeFilter === "doubles" && m.format !== "doubles") return false;

    if (!q) return true;
    const haystack = [m.opponent, m.partner, m.location, m.note]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  els.matchesList.replaceChildren();
  if (filtered.length === 0) {
    els.emptyState.textContent =
      allMatches.length === 0
        ? "Zatím tu nejsou žádné zapsané zápasy. Přihlas se a přidej první!"
        : "Žádný zápas neodpovídá zvolenému filtru.";
    els.emptyState.removeAttribute("hidden");
    return;
  }

  els.emptyState.setAttribute("hidden", "");
  filtered.forEach((match) => {
    const row = createEl("article", "match-card");

    const main = createEl("div", "match-main");
    const topMeta = createEl("div", "match-meta");

    const resultBadge = createEl(
      "span",
      `result-badge is-${match.result || "draw"}`,
      match.result === "win"
        ? "Výhra"
        : match.result === "loss"
        ? "Prohra"
        : "Remíza"
    );
    const formatTag = createEl(
      "span",
      "tag",
      match.format === "doubles" ? "Čtyřhra" : "Dvouhra"
    );
    const dateEl = createEl("time", "match-date", formatCzechDate(match.date));
    dateEl.setAttribute("datetime", match.date || "");

    topMeta.appendChild(resultBadge);
    topMeta.appendChild(formatTag);
    topMeta.appendChild(dateEl);

    const titleText =
      match.format === "doubles" && match.partner
        ? `Já & ${match.partner} vs. ${match.opponent}`
        : `vs. ${match.opponent}`;
    const titleEl = createEl("h3", "match-title", titleText);

    const detailsParts = [];
    if (match.location) detailsParts.push(`📍 ${match.location}`);
    if (match.note) detailsParts.push(match.note);
    const detailEl = detailsParts.length
      ? createEl("p", "match-note", detailsParts.join(" · "))
      : null;

    main.appendChild(topMeta);
    main.appendChild(titleEl);
    if (detailEl) main.appendChild(detailEl);

    const side = createEl("div", "match-side");
    const scoreBox = createEl("div", "match-score-box");
    scoreBox.appendChild(
      createEl("strong", "match-sets-score", `${match.setsMe ?? 0} : ${match.setsOpp ?? 0}`)
    );
    const setsList = Array.isArray(match.sets)
      ? match.sets.map((s) => `${s.me}:${s.opp}`).join(", ")
      : "";
    if (setsList) {
      scoreBox.appendChild(createEl("span", "match-set-breakdown", setsList));
    }
    side.appendChild(scoreBox);

    if (currentUser) {
      const actions = createEl("div", "match-actions");
      const editBtn = createEl("button", "btn btn-secondary btn-xs", "Upravit");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => openMatchModal(match));

      const deleteBtn = createEl("button", "btn btn-danger-ghost btn-xs", "Smazat");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", () => handleDeleteMatch(match));

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);
      side.appendChild(actions);
    }

    row.appendChild(main);
    row.appendChild(side);
    els.matchesList.appendChild(row);
  });
}

function updateAuthControls() {
  const loggedIn = Boolean(currentUser);
  if (els.addBtn) {
    if (loggedIn) els.addBtn.removeAttribute("hidden");
    else els.addBtn.setAttribute("hidden", "");
  }
  if (els.authHint) {
    if (loggedIn) els.authHint.setAttribute("hidden", "");
    else els.authHint.removeAttribute("hidden");
  }
  renderMatches();
}

function mapFirestoreError(error) {
  const code = error && error.code ? error.code : "";
  if (code === "permission-denied") {
    return "Nemáš oprávnění zapisovat do databáze (zkontroluj Firestore Rules pro svůj e-mail).";
  }
  return "Nepodařilo se uložit data do databáze. Zkus to prosím znovu.";
}

async function handleSaveMatch(event) {
  event.preventDefault();
  if (!currentUser) {
    setMatchFeedback("Pro uložení zápasu se nejprve přihlas.");
    return;
  }

  const date = els.dateInput ? els.dateInput.value : getTodayIso();
  const format = els.formatSelect ? els.formatSelect.value : "singles";
  const partner =
    format === "doubles" && els.partnerInput ? els.partnerInput.value.trim() : "";
  const opponent = els.opponentInput ? els.opponentInput.value.trim() : "";
  const location = els.locationInput ? els.locationInput.value.trim() : "";
  const note = els.noteInput ? els.noteInput.value.trim() : "";
  const sets = readSetsFromForm();

  if (!date) {
    setMatchFeedback("Vyber prosím datum zápasu.");
    return;
  }
  if (!opponent) {
    setMatchFeedback("Zadej prosím jméno soupeře.");
    return;
  }
  if (sets.length === 0 || sets.some((s) => s.invalid)) {
    setMatchFeedback("Zadej platné skóre alespoň jednoho setu (např. 21 a 15).");
    return;
  }

  const summary = summarizeSets(sets);
  const payload = {
    date,
    format,
    partner,
    opponent,
    location,
    note,
    sets,
    setsMe: summary.setsMe,
    setsOpp: summary.setsOpp,
    pointsMe: summary.pointsMe,
    pointsOpp: summary.pointsOpp,
    result: summary.result,
    authorUid: currentUser.uid,
    authorEmail: currentUser.email || "",
    updatedAt: serverTimestamp(),
  };

  setMatchFeedback("");
  if (els.submitBtn) els.submitBtn.disabled = true;

  try {
    if (editingMatchId) {
      await updateDoc(doc(db, COLLECTION_NAME, editingMatchId), payload);
    } else {
      await addDoc(collection(db, COLLECTION_NAME), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    closeMatchModal();
  } catch (error) {
    console.error("Chyba ukládání zápasu:", error);
    setMatchFeedback(mapFirestoreError(error));
  } finally {
    if (els.submitBtn) els.submitBtn.disabled = false;
  }
}

async function handleDeleteMatch(match) {
  if (!currentUser) return;
  const confirmed = window.confirm(
    `Opravdu chceš smazat zápas proti „${match.opponent}“ (${formatCzechDate(match.date)})?`
  );
  if (!confirmed) return;

  try {
    await deleteDoc(doc(db, COLLECTION_NAME, match.id));
  } catch (error) {
    console.error("Chyba mazání zápasu:", error);
    setBanner(mapFirestoreError(error), true);
  }
}

function subscribeMatches() {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("date", "desc")
  );

  onSnapshot(
    q,
    (snapshot) => {
      setBanner("");
      allMatches = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      allMatches.sort((a, b) => {
        const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
        if (dateCmp !== 0) return dateCmp;
        const aSec = a.createdAt && a.createdAt.seconds ? a.createdAt.seconds : 0;
        const bSec = b.createdAt && b.createdAt.seconds ? b.createdAt.seconds : 0;
        return bSec - aSec;
      });
      renderStats();
      renderMatches();
    },
    (error) => {
      console.error("Chyba čtení Firestore:", error);
      if (error && error.code === "permission-denied") {
        setBanner(
          'Databáze Firestore je připojená, ale zatím blokuje čtení (produkční režim). Vlož prosím pravidla v <a href="https://console.firebase.google.com/project/badmynton-fbfb6/firestore/rules" target="_blank" rel="noopener noreferrer">Firebase Console → Firestore Rules</a>.',
          true
        );
      } else {
        setBanner("Nepodařilo se načíst zápasy z databáze.", true);
      }
      renderStats();
      renderMatches();
    }
  );
}

function initBadminton() {
  if (els.addBtn) {
    els.addBtn.addEventListener("click", () => openMatchModal(null));
  }
  if (els.authHint) {
    els.authHint.addEventListener("click", () => {
      const loginBtn = document.getElementById("header-login-btn");
      if (loginBtn) loginBtn.click();
    });
  }
  if (els.formatSelect) {
    els.formatSelect.addEventListener("change", togglePartnerField);
  }
  els.setInputs.forEach((pair) => {
    if (pair.me) pair.me.addEventListener("input", updateLivePreview);
    if (pair.opp) pair.opp.addEventListener("input", updateLivePreview);
  });
  if (els.form) {
    els.form.addEventListener("submit", handleSaveMatch);
  }
  if (els.modalClose) {
    els.modalClose.addEventListener("click", closeMatchModal);
  }
  if (els.modal) {
    els.modal.addEventListener("click", (event) => {
      if (event.target === els.modal) closeMatchModal();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMatchModal();
  });
  if (els.searchInput) {
    els.searchInput.addEventListener("input", (event) => {
      searchTerm = event.target.value || "";
      renderMatches();
    });
  }

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateAuthControls();
  });

  renderFilters();
  renderStats();
  subscribeMatches();
}

initBadminton();
