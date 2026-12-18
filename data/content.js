window.SITE_CONTENT = {
  site: {
    brandName: "Ondřej Tenora",
    pageTitle: "Vítejte na stránce Ondřeje Tenory — Badminton",
    statusBadge: "Online · Badminton & osobní web",
    heroTitle: "Vítejte na stránce Ondřeje Tenory",
    heroSubtitle:
      "Oficiální stránka projektu Badmynton — novinky z kurtů, přehled tréninků a připravovaná členská sekce s přihlášením.",
    primaryCta: {
      label: "Badminton & statistiky",
      href: "#badminton",
    },
    secondaryCta: {
      label: "Nejnovější aktuality",
      href: "#novinky",
    },
    aboutTitle: "Web připravený k dalšímu růstu",
    aboutText:
      "Stránka běží zdarma přímo z GitHub Pages a každou změnu můžeme okamžitě publikovat. Aktuálně připravujeme napojení na Firebase pro přihlašování hráčů a ukládání dat v reálném čase.",
    contactEmail: "",
    socialLinks: [
      {
        label: "GitHub repozitář",
        href: "https://github.com/tondrasek123456-bit/badmynton",
      },
    ],
    footerNote: "Badmynton — osobní a badmintonový web Ondřeje Tenory.",
  },

  highlights: [
    {
      icon: "🏸",
      title: "Badminton na jednom místě",
      description:
        "Novinky, výsledky zápasů a přehled důležitých termínů přehledně na jednom webu.",
    },
    {
      icon: "🔐",
      title: "Přihlášení přes Firebase",
      description:
        "Bezpečné přihlášení přes Google nebo e-mail a heslo přímo v hlavičce webu.",
    },
    {
      icon: "⚡",
      title: "Okamžité aktualizace",
      description:
        "Každá úprava kódu nebo obsahu se po uložení automaticky propisuje rovnou na živý web.",
    },
  ],

  posts: [
    {
      id: "spusteni-webu",
      date: "2026-12-18",
      category: "Novinky",
      title: "Web Ondřeje Tenory je online!",
      summary:
        "První verze stránky úspěšně běží na GitHub Pages a je připravená na další funkce.",
      body: [
        "Vítejte na stránce Ondřeje Tenory. Základní web je úspěšně spuštěný a dostupný online.",
        "V dalších krocích sem doplníme přihlašování uživatelů a databázi přes Firebase, aby šlo přímo z webu pracovat s tréninky, výsledky nebo novinkami.",
      ],
    },
    {
      id: "plan-firebase",
      date: "2026-12-18",
      category: "Vývoj",
      title: "Co chystáme: přihlašování a databázi",
      summary:
        "Připravujeme napojení Firebase Authentication a Cloud Firestore bez nutnosti vlastního serveru.",
      body: [
        "Díky Firebase bude možné se na stránku bezpečně přihlásit a ukládat data do cloudové databáze v reálném čase.",
        "Veškeré změny se budou dál automaticky nasazovat přímo z repozitáře na GitHubu.",
      ],
    },
  ],

  projects: [
    {
      tag: "Aktivní",
      title: "Novinky a články",
      description:
        "Filtrování podle kategorií, vyhledávání v příspěvcích i čtení detailu článku v přehledném okně.",
      linkLabel: "Přejít na novinky",
      link: "#novinky",
    },
    {
      tag: "Aktivní",
      title: "Přihlášení a účty hráčů",
      description:
        "Firebase Authentication pro bezpečné přihlášení přes Google nebo e-mail a heslo.",
      linkLabel: "Otevřít účet",
      link: "#clenska-sekce",
    },
    {
      tag: "Aktivní",
      title: "Badminton & statistiky",
      description:
        "Evidence odehraných zápasů, docházky na kurt a automatický výpočet výher, setů i míčů v databázi Firestore.",
      linkLabel: "Zobrazit zápasy",
      link: "#badminton",
    },
  ],
};
