# Playwright MCP za ClubManager

## Namestitev in zagon na Windows

Konfiguracija v [`.codex/config.toml`](../.codex/config.toml) uporablja lokalni stdio strežnik `playwright`. Codex ga zažene prek `cmd.exe`, ki zna zagnati `npx.cmd`. Pripeta različica `@playwright/mcp@0.0.86` uporablja Chromium v brezokenskem načinu z izoliranim profilom. Posnetke in dnevnike zapisuje v prezrto mapo `node_modules/.cache/clubmanager-playwright-mcp/`. MCP ne potrebuje prijave, žetonov ali poverilnic.

1. Namesti odvisnosti, pripravi lokalno razvojno okolje in zaženi ClubManager po ukazih v [AGENTS.md](../AGENTS.md#zagon-in-preverjanje). V PowerShellu v ločenih terminalih iz korena izvedi `docker compose up -d --wait`, `npm.cmd --prefix backend run dev` in `npm.cmd --prefix frontend run dev`. Uporabi samo lokalno razvojno ali testno bazo. Za preverjanje prijavne strani demo uporabniki niso potrebni.
2. Če ustreznega Chromiuma še nimaš, ga na Windows namesti iz korena. Različica Playwrighta se ujema z odvisnostjo pripetega strežnika MCP.

   ```powershell
   npx.cmd --yes --package=playwright@1.66.0-alpha-2026-11-18 playwright install chromium
   ```

3. Zapri obstoječo sejo Codex CLI in iz korena zaženi `codex`. Če Codex vpraša, ali zaupaš projektu, preglej `.codex/config.toml` in potrdi zaupanje, da se lahko zažene projektni strežnik. V novi seji uporabi `/mcp` za pregled strežnika in orodij. Ukaz `codex mcp get playwright --json` iz korena prikaže naloženo konfiguracijo.

## Orodja in preverjanje

| Orodje | Uporaba |
| --- | --- |
| `browser_navigate` | Odpri `http://localhost:5173/prijava`. |
| `browser_snapshot` | Preveri naslov `ClubManager`, polji `E-poštni naslov` in `Geslo` ter gumb `Prijava`. |
| `browser_wait_for` | Po potrebi počakaj na opis `Prijava v aplikacijo kluba`. |
| `browser_console_messages` | Z `level: "error"` preglej napake v konzoli. |
| `browser_network_requests` | Z `includeStatic: false` preveri zahteve API-ja. Za neprijavljenega obiskovalca je `401` pri `GET /api/auth/jaz` pričakovan. |
| `browser_close` | Zapri brskalnik in počisti stanje izolirane seje. |

Codex omogoči samo orodja iz tabele. Playwrightov seznam dovoljenih izvorov je omejen na lokalni frontend in API. Ta nastavitev ne omeji vseh preusmeritev, zato v MCP odpiraj samo lokalni ClubManager in uporabljaj lokalne podatke. Profil peskovnika in pravila za ukaze agenta ostanejo v veljavi, orodja MCP pa imajo lasten seznam dovoljenih orodij.

## Rezultat preverjanja

Codex CLI 0.172.0 je na Windows prek MCP našel in uspešno poklical vseh šest orodij iz tabele. Posnetek prijavne strani je potrdil naslov, obe polji in gumb, `browser_wait_for` pa vidnost opisa. Obe sporočili o napaki v konzoli sta ustrezali pričakovanima zahtevama `GET /api/auth/jaz` z odgovorom `401`. Uporabljena je bila ločena lokalna baza brez demo uporabnikov ali vnosa poverilnic.

[Dokumentacija Playwright MCP](https://github.com/microsoft/playwright-mcp) · [Dokumentacija Codexa za MCP](https://developers.openai.com/codex/mcp)
