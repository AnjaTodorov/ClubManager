---
name: add-api-endpoint
description: Dodaj ali razširi končno točko REST API-ja ClubManager, ko zahteva vključuje Express pot, validacijo, pravice ali spremembo pogodbe JSON.
---

# Dodajanje končne točke API

1. Preberi zgodbo in merila v `docs/05-uporabniske-zgodbe.md` ali specifikaciji spremembe. Določi metodo, pot, vhod, odziv in vloge. Za ekipne podatke preveri, na katero ekipo in sezono se pravica nanaša. Pri podatkovnih spremembah poglej `docs/03-podatkovni-model.md` in `backend/prisma/schema.prisma` ter upoštevaj zaščito sheme in migracij iz `AGENTS.md`.
2. Najprej poišči najbližji modul v `backend/src/modules/` in obstoječi router. Za običajen vzorec uporabi `backend/src/modules/sezone/routes.ts`. Nov router registriraj v `backend/src/app.ts` pod `/api` za `zahtevajPrijavo`, razen če zahteva izrecno določa javno pot. Preveri vrstni red statičnih in parametriziranih poti ter ohrani obstoječo sejo in zaščito CSRF.
3. Uporabi `asinh` za asinhroni handler in validiraj vhod z Zod, `idIzPoti` in obstoječimi gradniki iz `backend/src/common/http.ts`. Pred dostopom do zaščitenih podatkov uporabi ustrezen obstoječ gradnik iz `backend/src/common/pravice.ts`. Uporabi skupni `prisma` iz `backend/src/common/prisma.ts` in preberi pravila povezanih zapisov, preden spreminjaš podatke.
4. Vrni status in JSON po pogodbi. Za napake uporabi `backend/src/common/errors.ts`, da ohraniš obliko `{ napaka, polja? }`. Uporabi slovenska sporočila, slovenske domenske identifikatorje brez šumnikov in relativne uvoze s pripono `.js`. Če ima sprememba odjemalca, uskladi klice prek `frontend/src/api.ts` in ustrezne tipe v `frontend/src/tipi.ts`.
5. Z [write-tests](../write-tests/SKILL.md) pokrij uspeh, neveljaven vhod in relevantne pravice. Za ekipno pot preveri tudi uporabnika iz druge ekipe. Pri pisanju v bazo preveri učinek uspešne zahteve in stanje po zavrnitvi. Kot primer uporabi `backend/test/sezone.test.ts`.

Pri spremembah udeležbe preveri vlogo in veljavnost članstva za ekipo, sezono in dan treninga tudi pred zapisom. Vrstica prisotnosti lahko ostane po spremembi članstva ali vloge.

## Preverjanje

Iz korena zaženi `docker compose up -d --wait db` in `npm --prefix backend test -- sezone.test.ts` z imenom ustrezne testne datoteke. Preglej pogodbo odziva in preveri, da pot doseže pričakovane middleware. Pred zaključkom izvedi skupni lint in obe celotni zbirki testov iz `AGENTS.md`.
