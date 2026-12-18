(function () {
  "use strict";

  const content = window.SITE_CONTENT;
  if (!content) {
    console.error("Chybí data v window.SITE_CONTENT (data/content.js).");
    return;
  }

  let activeCategory = "Vše";
  let searchQuery = "";
  let lastFocusedElement = null;

  function formatCzechDate(isoDate) {
    const parsed = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(parsed.getTime())) {
      return isoDate;
    }
    return new Intl.DateTimeFormat("cs-CZ", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(parsed);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && typeof value === "string") {
      el.textContent = value;
    }
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  /* Téma (světlý / tmavý režim) */
  function getStoredTheme() {
    try {
      return localStorage.getItem("site-theme");
    } catch {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem("site-theme", theme);
    } catch {
      // V režimu file:// může být localStorage omezené.
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = document.getElementById("theme-icon");
    if (icon) {
      icon.textContent = theme === "dark" ? "☀️" : "🌙";
    }
  }

  function initTheme() {
    const stored = getStoredTheme();
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(stored || (prefersDark ? "dark" : "light"));

    const toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        saveTheme(next);
      });
    }
  }

  /* Mobilní menu */
  function initMobileMenu() {
    const btn = document.getElementById("mobile-menu-toggle");
    const nav = document.getElementById("mobile-nav");
    if (!btn || !nav) return;

    btn.addEventListener("click", function () {
      const isOpen = !nav.hasAttribute("hidden");
      if (isOpen) {
        nav.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", "false");
      } else {
        nav.removeAttribute("hidden");
        btn.setAttribute("aria-expanded", "true");
      }
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Základní texty stránky */
  function renderSiteInfo() {
    const site = content.site || {};
    document.title =
      site.pageTitle ||
      (site.brandName
        ? site.brandName + " — Badminton & osobní web"
        : document.title);

    setText("brand-name", site.brandName);
    setText("footer-brand", site.brandName);
    setText("status-badge", site.statusBadge);
    setText("hero-title", site.heroTitle);
    setText("hero-subtitle", site.heroSubtitle);
    setText("about-title", site.aboutTitle);
    setText("about-text", site.aboutText);
    setText("footer-note", site.footerNote);
    setText("current-year", String(new Date().getFullYear()));

    const primaryCta = document.getElementById("primary-cta");
    if (primaryCta && site.primaryCta) {
      primaryCta.textContent = site.primaryCta.label;
      primaryCta.setAttribute("href", site.primaryCta.href);
    }

    const secondaryCta = document.getElementById("secondary-cta");
    if (secondaryCta && site.secondaryCta) {
      secondaryCta.textContent = site.secondaryCta.label;
      secondaryCta.setAttribute("href", site.secondaryCta.href);
    }

    const emailBtn = document.getElementById("contact-email-btn");
    if (emailBtn) {
      if (site.contactEmail) {
        emailBtn.textContent = site.contactEmail;
        emailBtn.setAttribute("href", "mailto:" + site.contactEmail);
        emailBtn.removeAttribute("hidden");
      } else {
        emailBtn.setAttribute("hidden", "");
      }
    }

    const socialContainer = document.getElementById("social-links");
    if (socialContainer && Array.isArray(site.socialLinks)) {
      socialContainer.replaceChildren();
      site.socialLinks.forEach(function (item) {
        const a = createEl("a", "social-link", item.label);
        a.setAttribute("href", item.href);
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
        socialContainer.appendChild(a);
      });
    }
  }

  /* Karta hlavních výhod */
  function renderHighlights() {
    const grid = document.getElementById("highlights-grid");
    if (!grid || !Array.isArray(content.highlights)) return;

    grid.replaceChildren();
    content.highlights.forEach(function (item) {
      const card = createEl("article", "highlight-card");
      card.appendChild(createEl("span", "highlight-metric", item.icon));
      card.appendChild(createEl("h3", "", item.title));
      card.appendChild(createEl("p", "", item.description));
      grid.appendChild(card);
    });
  }

  /* Novinky a filtrování */
  function getSortedPosts() {
    if (!Array.isArray(content.posts)) return [];
    return content.posts.slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
  }

  function renderCategoryFilters() {
    const container = document.getElementById("category-filters");
    if (!container) return;

    const posts = getSortedPosts();
    const categories = ["Vše"];
    posts.forEach(function (post) {
      if (post.category && !categories.includes(post.category)) {
        categories.push(post.category);
      }
    });

    container.replaceChildren();
    categories.forEach(function (category) {
      const btn = createEl(
        "button",
        "filter-pill" + (category === activeCategory ? " is-active" : ""),
        category
      );
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(category === activeCategory));
      btn.addEventListener("click", function () {
        activeCategory = category;
        renderCategoryFilters();
        renderPosts();
      });
      container.appendChild(btn);
    });
  }

  function renderPosts() {
    const grid = document.getElementById("posts-grid");
    const empty = document.getElementById("posts-empty");
    if (!grid || !empty) return;

    const query = searchQuery.trim().toLowerCase();
    const filtered = getSortedPosts().filter(function (post) {
      const matchesCategory =
        activeCategory === "Vše" || post.category === activeCategory;
      const haystack = [post.title, post.summary, post.category]
        .join(" ")
        .toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesCategory && matchesQuery;
    });

    grid.replaceChildren();
    if (filtered.length === 0) {
      empty.removeAttribute("hidden");
      return;
    }

    empty.setAttribute("hidden", "");
    filtered.forEach(function (post) {
      const card = createEl("article", "card");
      const top = createEl("div");

      const meta = createEl("div", "card-meta");
      meta.appendChild(createEl("span", "tag", post.category || "Článek"));
      const time = createEl("time", "", formatCzechDate(post.date));
      time.setAttribute("datetime", post.date);
      meta.appendChild(time);

      top.appendChild(meta);
      top.appendChild(createEl("h3", "", post.title));
      top.appendChild(createEl("p", "", post.summary));

      const readBtn = createEl("button", "card-action", "Přečíst článek →");
      readBtn.type = "button";
      readBtn.addEventListener("click", function () {
        openPostModal(post);
      });

      card.appendChild(top);
      card.appendChild(readBtn);
      grid.appendChild(card);
    });
  }

  function initSearch() {
    const input = document.getElementById("post-search");
    if (!input) return;
    input.addEventListener("input", function (event) {
      searchQuery = event.target.value || "";
      renderPosts();
    });
  }

  /* Projekty / ukázky */
  function renderProjects() {
    const grid = document.getElementById("projects-grid");
    if (!grid || !Array.isArray(content.projects)) return;

    grid.replaceChildren();
    content.projects.forEach(function (project) {
      const card = createEl("article", "card");
      const top = createEl("div");

      const meta = createEl("div", "card-meta");
      meta.appendChild(createEl("span", "tag", project.tag || "Ukázka"));
      top.appendChild(meta);
      top.appendChild(createEl("h3", "", project.title));
      top.appendChild(createEl("p", "", project.description));

      const link = createEl("a", "card-action", (project.linkLabel || "Otevřít") + " →");
      link.setAttribute("href", project.link || "#");

      card.appendChild(top);
      card.appendChild(link);
      grid.appendChild(card);
    });
  }

  /* Modální okno článku */
  function openPostModal(post) {
    const modal = document.getElementById("post-modal");
    const bodyEl = document.getElementById("modal-body");
    if (!modal || !bodyEl) return;

    lastFocusedElement = document.activeElement;
    setText("modal-category", post.category || "Článek");
    setText("modal-date", formatCzechDate(post.date));
    setText("modal-title", post.title);

    bodyEl.replaceChildren();
    const paragraphs = Array.isArray(post.body) ? post.body : [post.summary];
    paragraphs.forEach(function (paragraph) {
      bodyEl.appendChild(createEl("p", "", paragraph));
    });

    modal.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
    const closeBtn = document.getElementById("modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closePostModal() {
    const modal = document.getElementById("post-modal");
    if (!modal || modal.hasAttribute("hidden")) return;

    modal.setAttribute("hidden", "");
    document.body.style.overflow = "";
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function initModal() {
    const modal = document.getElementById("post-modal");
    const closeBtn = document.getElementById("modal-close");
    if (!modal || !closeBtn) return;

    closeBtn.addEventListener("click", closePostModal);
    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        closePostModal();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closePostModal();
      }
    });
  }

  /* Start */
  initTheme();
  initMobileMenu();
  initSearch();
  initModal();
  renderSiteInfo();
  renderHighlights();
  renderCategoryFilters();
  renderPosts();
  renderProjects();
})();
