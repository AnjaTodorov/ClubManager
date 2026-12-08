# Tehnični načrt – urejanje lastnega imena

- V modulu `uporabniki` dodaj `PATCH /api/uporabniki/jaz` za obstoječim preverjanjem seje in CSRF. Iz seje pridobi ID, validiraj strogo shemo Zod z obema vrednostma in posodobi samo `ime` ter `priimek`. Vrni standardni profil. Uporabi skill `add-api-endpoint` in ohrani ADR-0001, ADR-0004 in ADR-0005.
- V `Profil.tsx` prikaži obrazec na lastnem profilu. Ponovno uporabi `useOddaja`, `Polje`, skupni odjemalec `api`, osvežitev profila in `useAuth` za ime v meniju.
- S skillom `write-tests` dodaj Supertest za AC-01–AC-04, zlasti za poskus spremembe identitete ali vlog. V Playwright MCP preveri lastni profil, napako polja, veljaven zapis in ponovni izris po osvežitvi.
- Izvedi skupni lint in obe testni zbirki. Zabeleži dejanske izide in uporabljen postopek za PR.
