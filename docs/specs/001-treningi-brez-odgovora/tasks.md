# Osnutek nalog – Treningi brez mojega odgovora

Naloge sledijo [tehničnemu načrtu](plan.md) in potrjeni [specifikaciji](spec.md). Izvedba se začne po ročni potrditvi načrta. Oznake `Txx` pri odvisnostih označujejo naloge v tem dokumentu.

## Backend

- [x] **T01 – Uporabi `add-api-endpoint` in razširi pogodbo.** V obstoječi poti `GET /api/treningi` validiraj `brezMojegaOdgovora` in kombinacijo z obdobjem. Pusti običajno vejo in obliko odziva v veljavi. Merila `AC-01`, `AC-04`, `AC-10`. Odvisnost je potrjeni načrt.
- [x] **T02 – Sestavi pogoje igralnega članstva.** Iz seje določi uporabnika, preberi njegova igralna članstva in s Prismo zahtevaj ujemanje ekipe, sezone in lokalnega intervala članstva. Uporabi še `pogojVidnosti` ter obstoječi `ekipaId`, če je podan. Merila `AC-03`, `AC-04`. Odvisnost `T01`.
- [x] **T03 – Filtriraj po začetku, statusu in odgovoru.** Uporabi strogo časovno mejo, relacijski pogoj za že oddane odgovore, razvrščanje in omejitev po filtriranju. Ohrani `mojaPrisotnost: null`, če vrstica manjka, ter preveri, da branje ne zapisuje v evidenco. Merila `AC-01`, `AC-02`, `AC-05`, `AC-07`. Odvisnosti `T01`, `T02`.

## Frontend

- [x] **T04 – Dodaj preklop in filtrirani seznam.** V pogledu **Prihajajoči** dodaj filter, pri **Pretekli** ga ponastavi in ohrani običajno tabelo. Izvedi nalaganje z zaščito pred zapoznelimi odzivi ter dodaj prazno stanje, napako in **Poskusi znova**. Merila `AC-01`, `AC-07`, `AC-08`, `AC-10`. Odvisnost `T01`.
- [x] **T05 – Ponovno uporabi kartico in oddajo US-07.** V filtriranem seznamu prikaži `KarticaTreninga` z možnostjo odgovora tudi ob manjkajoči evidenci. Ohrani privzeti prikaz na nadzorni plošči, obrazec odsotnosti in validacijo polj. Merila `AC-05`, `AC-06`, `AC-08`, `AC-10`. Odvisnosti `T03`, `T04`.
- [x] **T06 – Uskladi seznam po oddaji in konfliktu.** Po uspehu odstrani odgovorjeni trening in osveži seznam. Pri `409` prikaži razlog na ravni strani in osveži. Pri drugih napakah ohrani trening in omogoči ponovni poskus. Merila `AC-06`, `AC-07`, `AC-08`, `AC-09`. Odvisnosti `T04`, `T05`.

## Testi in pregled

- [x] **T07 – Z `write-tests` napiši preizkuse branja.** Pokrij vrstni red, omejitev po filtriranju, status, mejo začetka, ekipo in sezono, lokalne meje članstva, mešane vloge, manjkajočo sejo ter običajni seznam in neveljavne parametre. Merila `AC-01`, `AC-02`, `AC-03`, `AC-04`, `AC-10`. Odvisnost `T03`.
- [x] **T08 – Z `write-tests` napiši preizkuse oddaje.** Preveri branje brez zapisa, nastanek ene evidence ob uspešnem odgovoru, `PRIDE`, `NE_PRIDE`, prazen rezultat, napako polja in oba scenarija `409`. Preveri tudi shranjeno stanje. Merila `AC-05`, `AC-06`, `AC-07`, `AC-08`, `AC-09`. Odvisnosti `T03`, `T07`.
- [x] **T09 – Preveri tok v Playwright MCP.** Na lokalnih testnih podatkih preveri vklop in izklop filtra, kartico brez evidence, oba odgovora, prazen prikaz, napako pri nalaganju, napako ob polju, odpoved med oddajo in preklop obdobja. Zabeleži orodja, odzive in opažanja. Merila `AC-01`, `AC-05`, `AC-06`, `AC-07`, `AC-08`, `AC-09`, `AC-10`. Odvisnosti `T06`, `T08`.
- [x] **T10 – Dopolni dokumentacijo.** V `docs/07-pregled-projekta.md` dodaj opis filtra in ponovljive korake lokalnega preverjanja. Povzemi dejansko uporabo obeh skillov in rezultate preverjanja. Merila `AC-01`, `AC-05`, `AC-06`, `AC-07`, `AC-08`, `AC-09`, `AC-10`. Odvisnost `T09`.
- [x] **T11 – Zaženi končna preverjanja.** Iz korena zaženi `npm run lint`, `npm --prefix frontend test` in `npm --prefix backend test` po `AGENTS.md`. Zabeleži izide, preveri pokritost AC-01 do AC-10 in preglej `git diff` za spremembe zunaj obsega. Merila `AC-01`–`AC-10`. Odvisnosti `T07`, `T08`, `T09`, `T10`.
