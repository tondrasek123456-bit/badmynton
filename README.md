# MůjWeb — Statický web zdarma s jednoduchými aktualizacemi

Tento projekt je hotový, responzivní statický web (HTML + CSS + JS) bez potřeby databáze nebo placeného serveru. Veškerý obsah (texty, novinky, články, projekty a kontakty) je oddělený do jediného souboru [`data/content.js`](data/content.js).

---

## 1. Jak si web hned vyzkoušet na počítači

Máš dvě možnosti:
1. **Nejrychlejší:** Otevři složku projektu a dvakrát klikni na soubor `index.html` — web se otevře rovnou v prohlížeči (funguje včetně filtrování, vyhledávání, tmavého režimu i čtení článků).
2. **Přes lokální server (volitelné):** V terminálu ve složce projektu spusť například:
   - `python -m http.server 8080` a otevři `http://localhost:8080`
   - nebo `npx serve .`

---

## 2. Jak web zdarma publikovat na internet (krok za krokem)

### Krok A: Nahrání projektu na GitHub (zdarma)
1. Založ si bezplatný účet na [github.com](https://github.com) (pokud ho ještě nemáš).
2. Klikni na **New repository** (Nový repozitář):
   - **Repository name:** např. `muj-web`
   - Viditelnost: **Public** (u bezplatného GitHub Pages musí být veřejný; u Cloudflare Pages může být i Private).
   - Klikni na **Create repository**.
3. Nahraj soubory:
   - **Bez instalace Gitu (nejjednodušší):** Na stránce nového repozitáře klikni na odkaz **uploading an existing file**, přetáhni celý obsah složky `muj-web` (`index.html`, `styles.css`, `app.js`, `.nojekyll` a složku `data/` s `content.js`) a klikni na **Commit changes**.
   - **Nebo přes Git v terminálu:**
     ```bash
     git init
     git add .
     git commit -m "První verze webu"
     git branch -M main
     git remote add origin https://github.com/TVOJE_JMENO/muj-web.git
     git push -u origin main
     ```

---

### Krok B: Výběr bezplatného hostingu

#### Varianta 1 (doporučená): Cloudflare Pages (zdarma, bez limitu přenesených dat)
1. Registruj se zdarma na [dash.cloudflare.com](https://dash.cloudflare.com).
2. V levém menu vyber **Workers & Pages** → **Create** → záložka **Pages** → **Connect to Git**.
3. Připoj svůj GitHub účet a vyber repozitář `muj-web`.
4. Nastavení buildu nech prázdné (jedná se o čistý statický web):
   - **Production branch:** `main`
   - **Build command:** *(nechat prázdné)*
   - **Build output directory:** `/` *(nebo nechat prázdné)*
5. Klikni na **Save and Deploy**. Během cca 30 sekund dostaneš veřejnou HTTPS adresu typu `https://muj-web.pages.dev`.

#### Varianta 2: GitHub Pages (vše na jednom místě na GitHubu)
1. Otevři svůj repozitář na GitHubu → **Settings** → v levém menu **Pages**.
2. V sekci **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` a složka `/ (root)` → klikni na **Save**.
3. Po 1–2 minutách se nahoře zobrazí odkaz na tvůj živý web, např. `https://tvojejmeno.github.io/muj-web/`.

---

## 3. Jak web pravidelně aktualizovat (za 30 sekund)

Kdykoliv chceš přidat novou zprávu, článek nebo změnit text:
1. Otevři svůj repozitář na GitHubu a klikni na soubor **`data/content.js`**.
2. Vpravo nahoře klikni na ikonu tužky (**Edit this file**).
3. Zkopíruj jeden blok v poli `posts`, vlož ho na začátek seznamu a změň `id`, `date` (`RRRR-MM-DD`), `category`, `title`, `summary` a `body`.
4. Klikni na zelené tlačítko **Commit changes**.
5. Hotovo — Cloudflare Pages i GitHub Pages si změnu automaticky stáhnou a do půl minuty ji uvidí každý na tvé veřejné adrese.

---

## 4. Vlastní doména (volitelné)
- U **Cloudflare Pages** stačí v projektu otevřít **Custom domains** → zadat svou doménu (např. `mojedomena.cz`).
- U **GitHub Pages** otevřeš **Settings → Pages → Custom domain** a nastavíš DNS záznamy u registrátora domény.
