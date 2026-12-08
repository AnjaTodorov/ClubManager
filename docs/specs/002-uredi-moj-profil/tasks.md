# Naloge – urejanje lastnega imena

- [x] T01 – Potrdi zgodbo, specifikacijo in načrt.
- [x] T02 – Implementiraj zaščiteni `PATCH` in validacijo. AC-01, AC-02, AC-04. Odvisnost T01.
- [x] T03 – Dodaj obrazec na lasten profil in osveži uporabniški kontekst. AC-01–AC-03. Odvisnost T02.
- [x] T04 – Dodaj integracijske teste in preveri tok v Playwright MCP. AC-01–AC-04. Odvisnosti T02 in T03.
- [x] T05 – Zaženi lint in obe zbirki testov ter zabeleži rezultate za PR. Odvisnost T04.

## Izvedeno preverjanje

- Skill `add-api-endpoint` je vodil razširitev zaščitenega modula `uporabniki`, ponovno uporabo validacije imen iz registracije in izbiro uporabnika iz seje.
- Skill `write-tests` je vodil pet preizkusov Supertest za uspešen zapis, neveljavne podatke, drug profil, manjkajočo sejo in zaščito CSRF.
- Playwright MCP je na namenski lokalni bazi preveril napako ob praznem imenu, odsotnost gumba za urejanje na tujem profilu in prikaz shranjenega imena s šumniki v profilu in glavi po osvežitvi.
- Skupni lint, 9 testov frontenda, 146 testov backenda, gradnja frontenda in preverjanje tipov backenda so uspešni.
