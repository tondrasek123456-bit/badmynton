# Badmynton — Workflow pro úpravy a automatické nasazení

Tento projekt je statický web (HTML + CSS + JS + Firebase Web SDK) hostovaný na **GitHub Pages** z větve `main`:
- Repozitář: `https://github.com/tondrasek123456-bit/badmynton`
- Živý web: `https://tondrasek123456-bit.github.io/badmynton/`

## Pravidla pro AI agenta při každé úpravě

1. **Nejprve synchronizuj lokální stav:** Před úpravou zkontroluj `git status` a případně stáhni novinky z `origin/main` (`git pull --rebase`), pokud byl repozitář upraven z jiného PC nebo přes GitHub web.
2. **Bez buildu:** Projekt nepoužívá bundler ani Node build krok. Všechny JS soubory (včetně Firebase Web SDK přes ESM CDN `https://www.gstatic.com/firebasejs/...`) musí fungovat přímo v prohlížeči na GitHub Pages.
3. **Ověření:** Po úpravách zkontroluj syntaktickou správnost a funkčnost (žádné rozbité relativní cesty ani chybějící skripty).
4. **Automatické propisování na web:** Jakmile jsou změny hotové a ověřené, rovnou je ulož do Gitu a odešli na GitHub (`git add`, `git commit`, `git push origin main`), aby se do ~30–60 sekund automaticky projevily na živém webu. (Pokud ještě není dokončené přihlášení přes `gh auth login`, upozorni uživatele.)
5. **Bezpečnost Firebase:** Nikdy do repozitáře neukládej privátní servisní klíče (`serviceAccountKey.json`, tajné tokeny). Klientský `firebaseConfig` v kódu je veřejný identifikátor projektu; veškeré oprávnění přístupu k datům musí vynucovat **Firestore Security Rules** a **Firebase Authentication**.
