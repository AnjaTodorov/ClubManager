---
name: write-tests
description: Napiši ali dopolni teste Vitest za sprejemne kriterije, regresije, Express API in odjemalca REST v ClubManagerju.
---

# Pisanje testov

1. Iz meril uporabniške zgodbe ali opisa napake izberi opazno vedenje. Test umesti v `backend/test/` ali `frontend/test/` kot `*.test.ts`. Obstoječi testi uporabljajo `describe`, `it` in `expect` iz `vitest`, s slovenskimi opisi in oznakami `US` oziroma `AC`, kjer se nanašajo na zgodbo.
2. Za backend uporabi `ustvariAplikacijo()` iz `backend/src/app.ts` in zahtevke Supertest. `backend/test/pomoc.ts` ponuja `odjemalec(app)` s piškotki seje in glavo `X-Requested-With: ClubManager`, `prijavljen(app, ePosta)` za prijavo ter `ustvariKlub()` in druge fixture. Uporabi `pocistiBazo()` v `beforeEach` za primere, ki potrebujejo čisto bazo, in pripravi podatke po čiščenju. Za časovno odvisne primere poglej `dan()` in `dodajDni()` v `backend/test/sezone.test.ts`.
3. Pri backend testu preveri bistvena polja odziva poleg statusne kode, pri zapisu pa preveri shranjeno stanje. Če je pomembna pravica, preveri neprijavljenega, upravičenega in prijavljenega brez ustrezne vloge ali članstva v ciljni ekipi. Za regresijo reproduciraj konkretni napačni primer.
4. Za frontend sledi `frontend/test/api.test.ts`: uporabi `vi.fn<typeof fetch>()`, `vi.stubGlobal` in `vi.unstubAllGlobals()` v `afterEach`. Preveri pogodbo zahtevka, sporočila `ApiNapaka` ali dogodke seje, odvisno od spremembe. Ti testi tečejo brez Vite strežnika in brez backenda.

## Preverjanje

- Backend potrebuje PostgreSQL. Zaženi `docker compose up -d --wait db`. `backend/test/globalSetup.ts` izvede `prisma migrate deploy` na namenski testni bazi. Vitest izvaja datoteke zaporedno, ker si delijo bazo. Uporabi privzeto `clubmanager_test` ali že pripravljeno namensko bazo, saj `pocistiBazo()` prazni tabele. Ohrani ločene baze za sočasne zagone.
- Iz korena zaženi ciljno datoteko z `npm --prefix backend test -- sezone.test.ts` ali `npm --prefix frontend test -- api.test.ts` in ustrezno prilagodi ime. Nato izvedi `npm run lint`, `npm --prefix frontend test` in `npm --prefix backend test` ter zabeleži rezultate.
- Pri spremembi udeležbe preveri tudi zapis, ustvarjen pred odvzemom igralne vloge. Pri preverjanju v brskalniku uporabi trening zunaj prvih osmih aktivnosti na nadzorni plošči in po oddaji preveri dostop do odgovora prek podrobnosti treninga.
