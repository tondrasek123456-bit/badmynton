import { auth } from "./firebase-config.js";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const els = {
  headerLoginBtn: document.getElementById("header-login-btn"),
  headerUserMenu: document.getElementById("header-user-menu"),
  headerUserLink: document.getElementById("header-user-link"),
  headerUserAvatar: document.getElementById("header-user-avatar"),
  headerUserName: document.getElementById("header-user-name"),
  headerLogoutBtn: document.getElementById("header-logout-btn"),
  memberGuestCard: document.getElementById("member-guest-card"),
  memberAuthCard: document.getElementById("member-auth-card"),
  memberOpenAuthBtn: document.getElementById("member-open-auth-btn"),
  memberGreeting: document.getElementById("member-greeting"),
  memberEmail: document.getElementById("member-email"),
  memberProvider: document.getElementById("member-provider"),
  memberLogoutBtn: document.getElementById("member-logout-btn"),
  modal: document.getElementById("auth-modal"),
  modalClose: document.getElementById("auth-modal-close"),
  modalTitle: document.getElementById("auth-modal-title"),
  tabLogin: document.getElementById("auth-tab-login"),
  tabRegister: document.getElementById("auth-tab-register"),
  googleBtn: document.getElementById("auth-google-btn"),
  form: document.getElementById("auth-form"),
  nameGroup: document.getElementById("auth-name-group"),
  nameInput: document.getElementById("auth-name"),
  emailInput: document.getElementById("auth-email"),
  passwordInput: document.getElementById("auth-password"),
  submitBtn: document.getElementById("auth-submit-btn"),
  resetBtn: document.getElementById("auth-reset-btn"),
  feedback: document.getElementById("auth-feedback"),
};

let authMode = "login";
let lastFocusedEl = null;

function mapFirebaseError(error) {
  const code = error && error.code ? error.code : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Nesprávný e-mail nebo heslo.";
    case "auth/invalid-email":
      return "Zadej prosím platnou e-mailovou adresu.";
    case "auth/email-already-in-use":
      return "Tento e-mail už má založený účet. Zkus se přihlásit.";
    case "auth/weak-password":
      return "Heslo musí mít alespoň 6 znaků.";
    case "auth/too-many-requests":
      return "Příliš mnoho pokusů. Zkus to prosím za chvíli.";
    case "auth/popup-closed-by-user":
      return "Přihlášení přes Google bylo zavřeno před dokončením.";
    case "auth/popup-blocked":
      return "Prohlížeč zablokoval vyskakovací okno pro Google přihlášení. Povol prosím pop-up okna.";
    case "auth/unauthorized-domain":
      return "Tato doména ještě není povolená ve Firebase Console (Authentication → Settings → Authorized domains).";
    case "auth/operation-not-allowed":
      return "Tento způsob přihlášení není zapnutý ve Firebase Console (Authentication → Sign-in method).";
    default:
      return "Přihlášení se nepodařilo. Zkus to prosím znovu.";
  }
}

function setFeedback(message, type = "error") {
  if (!els.feedback) return;
  if (!message) {
    els.feedback.textContent = "";
    els.feedback.setAttribute("hidden", "");
    els.feedback.classList.remove("is-success", "is-error");
    return;
  }
  els.feedback.textContent = message;
  els.feedback.classList.remove("is-success", "is-error");
  els.feedback.classList.add(type === "success" ? "is-success" : "is-error");
  els.feedback.removeAttribute("hidden");
}

function setLoading(isLoading) {
  const buttons = [els.submitBtn, els.googleBtn, els.resetBtn];
  buttons.forEach((btn) => {
    if (btn) btn.disabled = isLoading;
  });
}

function setMode(mode) {
  authMode = mode;
  const isRegister = mode === "register";

  if (els.tabLogin) {
    els.tabLogin.classList.toggle("is-active", !isRegister);
    els.tabLogin.setAttribute("aria-selected", String(!isRegister));
  }
  if (els.tabRegister) {
    els.tabRegister.classList.toggle("is-active", isRegister);
    els.tabRegister.setAttribute("aria-selected", String(isRegister));
  }
  if (els.nameGroup) {
    if (isRegister) {
      els.nameGroup.removeAttribute("hidden");
    } else {
      els.nameGroup.setAttribute("hidden", "");
    }
  }
  if (els.resetBtn) {
    if (isRegister) {
      els.resetBtn.setAttribute("hidden", "");
    } else {
      els.resetBtn.removeAttribute("hidden");
    }
  }
  if (els.modalTitle) {
    els.modalTitle.textContent = isRegister ? "Vytvořit účet" : "Přihlášení";
  }
  if (els.submitBtn) {
    els.submitBtn.textContent = isRegister ? "Zaregistrovat se" : "Přihlásit se";
  }
  if (els.passwordInput) {
    els.passwordInput.setAttribute(
      "autocomplete",
      isRegister ? "new-password" : "current-password"
    );
  }
  setFeedback("");
}

function openAuthModal(mode = "login") {
  if (!els.modal) return;
  lastFocusedEl = document.activeElement;
  setMode(mode);
  els.modal.removeAttribute("hidden");
  document.body.style.overflow = "hidden";
  if (els.emailInput) {
    els.emailInput.focus();
  }
}

function closeAuthModal() {
  if (!els.modal || els.modal.hasAttribute("hidden")) return;
  els.modal.setAttribute("hidden", "");
  document.body.style.overflow = "";
  setFeedback("");
  if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
    lastFocusedEl.focus();
  }
}

function getProviderLabel(user) {
  if (!user || !Array.isArray(user.providerData) || user.providerData.length === 0) {
    return "E-mail a heslo";
  }
  const providers = user.providerData.map((p) => p.providerId);
  if (providers.includes("google.com")) return "Google účet";
  return "E-mail a heslo";
}

function getDisplayName(user) {
  if (!user) return "";
  if (user.displayName && user.displayName.trim()) {
    return user.displayName.trim();
  }
  if (user.email) {
    return user.email.split("@")[0];
  }
  return "Hráč";
}

function renderAuthState(user) {
  const isLoggedIn = Boolean(user);
  const displayName = getDisplayName(user);
  const initial = displayName ? displayName.charAt(0).toUpperCase() : "U";

  if (els.headerLoginBtn) {
    if (isLoggedIn) {
      els.headerLoginBtn.setAttribute("hidden", "");
    } else {
      els.headerLoginBtn.removeAttribute("hidden");
    }
  }

  if (els.headerUserMenu) {
    if (isLoggedIn) {
      els.headerUserMenu.removeAttribute("hidden");
    } else {
      els.headerUserMenu.setAttribute("hidden", "");
    }
  }

  if (els.headerUserAvatar) {
    els.headerUserAvatar.textContent = initial;
  }
  if (els.headerUserName) {
    els.headerUserName.textContent = displayName;
  }

  if (els.memberGuestCard && els.memberAuthCard) {
    if (isLoggedIn) {
      els.memberGuestCard.setAttribute("hidden", "");
      els.memberAuthCard.removeAttribute("hidden");
    } else {
      els.memberGuestCard.removeAttribute("hidden");
      els.memberAuthCard.setAttribute("hidden", "");
    }
  }

  if (isLoggedIn) {
    if (els.memberGreeting) {
      els.memberGreeting.textContent = `Vítej, ${displayName}!`;
    }
    if (els.memberEmail) {
      els.memberEmail.textContent = user.email || "—";
    }
    if (els.memberProvider) {
      els.memberProvider.textContent = getProviderLabel(user);
    }
  }
}

async function handleEmailSubmit(event) {
  event.preventDefault();
  if (!els.emailInput || !els.passwordInput) return;

  const email = els.emailInput.value.trim();
  const password = els.passwordInput.value;
  const name = els.nameInput ? els.nameInput.value.trim() : "";

  if (!email) {
    setFeedback("Zadej prosím e-mail.");
    return;
  }
  if (password.length < 6) {
    setFeedback("Heslo musí mít alespoň 6 znaků.");
    return;
  }

  setFeedback("");
  setLoading(true);
  try {
    if (authMode === "register") {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      if (name) {
        await updateProfile(credential.user, { displayName: name });
        renderAuthState(credential.user);
      }
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    if (els.form) els.form.reset();
    closeAuthModal();
  } catch (error) {
    console.error("Chyba Firebase Auth:", error);
    setFeedback(mapFirebaseError(error));
  } finally {
    setLoading(false);
  }
}

async function handleGoogleLogin() {
  setFeedback("");
  setLoading(true);
  try {
    await signInWithPopup(auth, googleProvider);
    closeAuthModal();
  } catch (error) {
    console.error("Chyba Google přihlášení:", error);
    setFeedback(mapFirebaseError(error));
  } finally {
    setLoading(false);
  }
}

async function handlePasswordReset() {
  const email = els.emailInput ? els.emailInput.value.trim() : "";
  if (!email) {
    setFeedback("Nejprve vyplň svůj e-mail výše a pak klikni na obnovení hesla.");
    return;
  }

  setFeedback("");
  setLoading(true);
  try {
    await sendPasswordResetEmail(auth, email);
    setFeedback("Odkaz pro nastavení nového hesla jsme poslali na tvůj e-mail.", "success");
  } catch (error) {
    console.error("Chyba resetu hesla:", error);
    setFeedback(mapFirebaseError(error));
  } finally {
    setLoading(false);
  }
}

async function handleLogout() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Chyba odhlášení:", error);
  }
}

function initAuthUI() {
  if (els.headerLoginBtn) {
    els.headerLoginBtn.addEventListener("click", () => openAuthModal("login"));
  }
  if (els.memberOpenAuthBtn) {
    els.memberOpenAuthBtn.addEventListener("click", () => openAuthModal("login"));
  }
  if (els.headerLogoutBtn) {
    els.headerLogoutBtn.addEventListener("click", handleLogout);
  }
  if (els.memberLogoutBtn) {
    els.memberLogoutBtn.addEventListener("click", handleLogout);
  }
  if (els.tabLogin) {
    els.tabLogin.addEventListener("click", () => setMode("login"));
  }
  if (els.tabRegister) {
    els.tabRegister.addEventListener("click", () => setMode("register"));
  }
  if (els.googleBtn) {
    els.googleBtn.addEventListener("click", handleGoogleLogin);
  }
  if (els.form) {
    els.form.addEventListener("submit", handleEmailSubmit);
  }
  if (els.resetBtn) {
    els.resetBtn.addEventListener("click", handlePasswordReset);
  }
  if (els.modalClose) {
    els.modalClose.addEventListener("click", closeAuthModal);
  }
  if (els.modal) {
    els.modal.addEventListener("click", (event) => {
      if (event.target === els.modal) {
        closeAuthModal();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAuthModal();
    }
  });

  onAuthStateChanged(auth, (user) => {
    renderAuthState(user);
  });
}

initAuthUI();
