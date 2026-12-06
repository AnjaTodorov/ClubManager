# ClubManager

## Zagon in preverjanje

Ukaze izvajaj iz korena repozitorija. CI uporablja Node.js 24. Lokalno je preverjen Node.js v26.14.0 z npm 11.21.3. Za preverjanje backend testov je potreben zagnan Docker s Compose. V PowerShellu lahko namesto `npm` uporabiš `npm.cmd`, če pravilnik blokira `npm.ps1`.

```bash
npm ci
npm --prefix frontend ci
npm --prefix backend ci
docker compose up -d --wait
```

Namestitev backenda z `postinstall` ustvari odjemalca Prisma. Lastnik naj pred prvim lokalnim zagonom pripravi `backend/.env` iz verzionirane predloge `backend/.env.example` (PowerShell `Copy-Item backend/.env.example backend/.env`, Bash `cp backend/.env.example backend/.env`). Obstoječo datoteko naj ohrani. Lastnik nato na lokalni razvojni bazi požene `npm --prefix backend run db:deploy` in po potrebi `npm --prefix backend run db:seed`. Seed najprej izprazni bazo.

- Backend v prvem terminalu: `npm --prefix backend run dev` (API na `http://localhost:3000/api`, preverjanje na `/api/health`).
- Frontend v drugem terminalu: `npm --prefix frontend run dev` (Vite na `http://localhost:5173`, posrednik za `/api`).
- Lint frontenda in backenda: `npm run lint` iz korena. Posamezni aplikaciji nimata lastnega skripta `lint`.
- Testi frontenda: `npm --prefix frontend test`.
- Testi backenda: `docker compose up -d --wait db`, nato `npm --prefix backend test`. Vitest uporablja testne vrednosti iz `backend/vitest.config.ts` in ne nalaga lokalnega `.env`; privzeta baza je `clubmanager_test` na `localhost:5433`. `TEST_DATABASE_URL` sme kazati samo na namensko testno bazo, saj testi praznijo tabele.
- CI za teste uporablja `npm --prefix frontend run test:coverage` in `npm --prefix backend run test:coverage`. Za preverjanje tipov oziroma gradnje uporabi `npm --prefix frontend run build` in `npm --prefix backend run build`.

Pred zaključkom vsake spremembe sam zaženi skupni lint in oba testna ukaza. Poročaj o izhodu vseh treh preverjanj in navedi morebitno napako ali manjkajoč predpogoj. Pripravi spremembe v ločeni veji za PR v `main`.

## Struktura in kontekst

- `frontend/src/` je React, React Router in Vite v TypeScriptu. `App.tsx` sestavlja strani iz `pages/`, `components/` vsebuje skupni UI, `api.ts` pa osrednjega odjemalca REST. `tipi.ts` vsebuje skupne tipe podatkov, `auth.tsx` upravlja stanje seje, testi so v `frontend/test/`.
- `backend/` je modularni monolit v Expressu in TypeScriptu. `src/app.ts` sestavi API pod `/api`, `src/server.ts` zažene strežnik, `src/modules/` razdeli funkcionalnosti po domeni, `src/common/` hrani skupne gradnike. `prisma/schema.prisma` določa shemo PostgreSQL, `test/` vsebuje teste Vitest in Supertest.
- Prijava uporablja strežniško sejo in piškotek na istem izvoru. V produkciji Express streže tudi zgrajeni frontend. `.github/workflows/ci-cd.yml` na PR in push v `main` izvaja lint, gradnjo in teste s PostgreSQL 16. Uspešen push v `main` objavi sliko v GHCR in jo namesti na Render.
- Za zahteve, vloge in merila sprejemljivosti pred spremembo preberi [uporabniške zgodbe](docs/05-uporabniske-zgodbe.md) in po potrebi [obseg](docs/02-funkcionalnosti-in-obseg.md). Za pregled MVP je na voljo [pregled projekta](docs/07-pregled-projekta.md).
- Pred spremembo arhitekture, sej, podatkov ali načina računanja statistike preberi relevantne odločitve v [docs/adr/](docs/adr/) ter [arhitekturo](docs/04-arhitektura-in-tehnoloski-sklad.md) ali [podatkovni model](docs/03-podatkovni-model.md). Pred spremembo uporabniškega toka preveri [wireframe opise](docs/06-wireframes.md) in [skice](docs/wireframes/).
- Za delo na API-ju uporabi [add-api-endpoint](.agents/skills/add-api-endpoint/SKILL.md), za pripravo testov pa [write-tests](.agents/skills/write-tests/SKILL.md).

## Konvencije

- Uporabljaj TypeScript, dve preslednici za zamik in enojne narekovaje. Uporabi `import type` za uvoze tipov. Backend uporablja ESM in pripono `.js` pri relativnih uvozih, frontend relativne uvoze praviloma piše brez pripone.
- Sledi slovenskim domenskim imenom brez šumnikov v identifikatorjih (`pocistiBazo`, `datumZacetka`) in slovenskim sporočilom za uporabnike. Funkcije in spremenljivke imej v `camelCase`, komponente in tipe v `PascalCase`, testne datoteke pa poimenuj `*.test.ts` v `test/` ustrezne aplikacije.
- Pri API-ju uporabi obstoječe gradnike Zod, `asinh` za asinhrone Express handlerje, skupni odjemalec Prisma in obstoječa pravila vlog iz `src/common/pravice.ts`. Ohrani obliko napak `{ napaka, polja? }`. V frontendu za API kliči skupni `api` iz `frontend/src/api.ts`.

## Varnost in zaščitene poti

- **Profil Codex CLI.** V zaupanja vrednem projektu `.codex/config.toml` izbere `clubmanager`. Datoteke `.env` in `.env.*`, vzorci ključev ter izbrane uporabniške poverilnice so nedostopni v podprtem peskovniku. Vzorec vključuje tudi javno predlogo, katere verzionirano vsebino si lahko ogledaš z `git show HEAD:backend/.env.example`. `.codex/`, `.github/workflows/`, `backend/prisma/migrations/`, `backend/prisma/schema.prisma`, `Dockerfile` in `docker-compose.yml` so samo za branje. Vzorci `**` so omejeni na pregled do šestih ravni ob zagonu procesa.
- **Okolje in ukazi.** Profil podeduje samo izrecno navedene sistemske spremenljivke za lupino in razvojna orodja. `DATABASE_URL`, `TEST_DATABASE_URL`, `SESSION_SECRET` in produkcijske poverilnice niso na seznamu. `.codex/rules/safety.rules` zavrne ujemajoče se ukaze, vključno z neposrednim `git push` (tudi prisilnim), resetom delovne kopije in rekurzivnim brisanjem prek `rm`. Pravila preverjajo predpone ukazov in imajo omejen doseg pri ovojih, skriptah in alternativnih orodjih.
- **Navodilo agentu.** Brez izrecne potrditve uporabnika ne spreminjaj zgornjih zaščitenih poti, `backend/src/config.ts`, drugih konfiguracij okolja ali namestitve in nastavitev v `.codex/`. Ne beri, spreminjaj ali izpisuj dejanskih skrivnosti. Ne uporabljaj destruktivnih ukazov, ponastavitev ali ponovnega polnjenja obstoječe baze in ne obidi omejitev prek skripte, ovoja, drugega orodja ali profila.
- Zaženi `codex` iz korena in preglej zahtevano zaupanje projektu. Nastavitve veljajo v novi seji z aktivnim profilom in podprtim peskovnikom. Na Windows je izbran MXC. Na napravi brez MXC lahko lastnik uporabi nastavljen `elevated` z `codex -c windows.sandbox=elevated`. Način `unelevated` teh zavrnitev branja ne podpira. Uporabnik ali upravljana politika lahko spremeni izbrani profil. Ta navodila veljajo tudi v sejah, kjer profil ni uveljavljen.
- V CLI z `/hooks` preglej in potrdi projektni hook. Uspešno izvajanje `PostToolUse` je bilo preverjeno: dnevnik je po spremembah prek `apply_patch` izpisal »Hook · ESLint passed for backend/src/server.ts«. Izvorne datoteke urejaj prek `apply_patch`, da `PostToolUse` za obstoječe spremenjene datoteke TypeScript v `frontend/src/` in `backend/src/` takoj požene ESLint. Urejevalnik in spremembe prek lupine hooka ne sprožijo. Pred oddajo je skupni lint obvezen.

## Playwright MCP

- Uporabi `playwright` za preverjanje izrisa obstoječih strani, dostopnih oznak in napak v brskalniku. Preverjaj samo lokalni ClubManager na `http://localhost:5173` ali njegov lokalni API na `http://localhost:3000` z razvojnimi oziroma testnimi podatki.
- Po zagonu aplikacije uporabi `browser_navigate` in `browser_snapshot`. Po potrebi preveri konzolo in omrežne zahteve ter na koncu uporabi `browser_close`. Namestitev Chromiuma, zagon Codexa in pričakovani rezultat so opisani v [docs/playwright-mcp.md](docs/playwright-mcp.md).

## ClubManager MCP

- Uporabi `clubmanager` za branje lokalnega razporeda in oddajo odgovora namenskega igralca. Za zapis potrebuješ izrecno zahtevo uporabnika. Pred oddajo z `seznam_treningov` preveri točen ID treninga. Navodila za račun, zagon in preizkus so v [mcp-server/README.md](mcp-server/README.md).
