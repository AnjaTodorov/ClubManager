# Tehnični načrt – Treningi brez mojega odgovora

Podlaga je potrjena [specifikacija](spec.md). Predlagani poseg zajema obstoječi modul treningov in stran **Treningi**. Izvedba sledi po ročnem pregledu in potrditvi načrta.

## Obstoječa izvedba in ugotovljena neskladja

| Obstoječe stanje | Pomen za potrjeno specifikacijo |
| --- | --- |
| `GET /api/treningi` sprejme `obdobje` in neobvezni `ekipaId`. Prihajajoče razvršča po začetku in omeji na 100, časovni pogoj pa primerja **konec** treninga. | Tudi tekoči ali odpovedani trening je lahko v običajnem prihajajočem pogledu. Filter potrebuje ločen pogoj `NACRTOVAN` in `zacetek > zdaj`, uveljavljen pred omejitvijo. Običajna veja ohrani sedanje pogoje. |
| `pogojVidnosti` za običajnega člana primerja začetke z mejami datumov v UTC. `uskladiPrisotnosti` uporablja koledarski dan `dan(zacetek)` v `Europe/Ljubljana`. Administrator ima pri običajnem branju širšo vidnost. | Ob polnoči se lahko pravili razlikujeta. Specifikacija zahteva njun presek, zato filter ohrani obstoječo vidnost in dodatno zahteva igralno članstvo na lokalni dan treninga. Širša vidnost administratorja mu sama ne da pravice do odgovora. |
| Seznam v `Treningi.tsx` prikazuje tabelo. Odgovarjanje iz US-07 je v `KarticaTreninga` na nadzorni plošči. Kartica prikaže gumba samo, če `mojaPrisotnost` obstaja. | Novega prikaza ni mogoče sestaviti samo iz obstoječega filtra in nespremenjene kartice. Filtrirani prikaz potrebuje izrecno možnost odgovora tudi, ko API vrne `mojaPrisotnost: null`. |
| `PUT /api/treningi/:id/udelezba/:igralecId` uporablja sejo, zaščito CSRF in preverjanje lastnega ID-ja ter vidnosti treninga. Prepozno ali odpovedano oddajo zavrne s `409`. Pred zapisom z `uskladiPrisotnosti` pripravi manjkajoče evidence. | Ponovno uporabimo sedanji zapis in validacijo odsotnosti. Samo branje filtra ne kliče usklajevanja. Obstoječa pot `PUT` upravičenost pri zapisu po usklajevanju preveri z obstojem vrstice, zato že obstoječa vrstica sama pri novem filtru ne šteje kot dokaz veljavnega igralnega članstva. |
| `useOddaja` vrne uspeh oziroma neuspeh in besedilo napake za prikaz. `useNalozi` ne zavrne zapoznelih odzivov. | Pri filtriranem prikazu mora stran prejeti status `409` in obdržati pojasnilo po odstranitvi kartice. Hitro preklapljanje in sočasna osvežitev zahtevata varovanje pred zastarelimi odzivi. |

## Backend in pogodba API-ja

1. Z uporabo skilla [add-api-endpoint](../../../.agents/skills/add-api-endpoint/SKILL.md) razširi obstoječi `GET /api/treningi` s parametrom `brezMojegaOdgovora=true`. Zod sprejme izrecna niza `true` in `false`. Odsoten parameter in `false` ohranita običajno vedenje. Neveljaven parameter ali kombinacija `true` z `obdobje=pretekli` vrne `400` v obstoječi obliki `{ napaka, polja? }`. Obstoječi `ekipaId` nadalje zoži rezultat.
2. Za avtorizacijo ponovno uporabi `zahtevajPrijavo`, `trenutni` in `pogojVidnosti`. ID igralca za filter vedno izhaja iz seje. Brez seje API vrne `401`, pri veljavni seji brez upravičenih treningov pa `200` in `[]`.
3. S Prismo pridobi samo članstva prijavljenega uporabnika z vlogo `IGRALEC` ter polji `ekipaId`, `sezonaId`, `datumPridruzitve` in `datumOdhoda`. Če je seznam prazen, zaključi z `[]`. Iz vsakega članstva sestavi vejo `OR` z isto ekipo in sezono ter polodprtim intervalom za `Trening.zacetek`. Začetna meja je lokalna polnoč na dan pridružitve. Zgornja meja je lokalna polnoč **naslednjega** koledarskega dne po odhodu, če je odhod določen. Pri pretvorbi uporabi isti časovni pas kot `dan`, pri čemer upoštevaj poletni in zimski čas.
4. V istem `prisma.trening.findMany` z `AND` združi članstva, `pogojVidnosti`, morebitni `ekipaId`, `status: NACRTOVAN`, `zacetek > zdaj` in relacijski pogoj `prisotnosti.none` za sejnemu uporabniku pripadajoče vrstice s statusom `PRIDE` ali `NE_PRIDE`. Tako sta `NI_ODGOVORA` in manjkajoča vrstica vključena, odgovori soigralcev pa nimajo vpliva. Uporabi `zEkipo` in `izpisTreningov`. Čas `zdaj` zajemi enkrat na zahtevo. Razvrsti po `zacetek` in nato po `id` za enake termine ter uporabi `take: 100` po vseh pogojih.
5. Odziv ostane seznam obstoječih objektov `Trening`. Manjkajoča vrstica je še vedno `mojaPrisotnost: null`. Filtrirani `GET` ne zapisuje evidence prisotnosti. Oba odgovora uporabljata isti `PUT`, s trenutno glavo CSRF in enakimi pravili za razlog, komentar in čas.

## Frontend

- V `Treningi.tsx` dodaj dostopen preklop **Brez mojega odgovora** samo ob izbranem pogledu **Prihajajoči**. Predlagano je, da ga lahko vidi vsak prijavljeni uporabnik, saj primernost določi strežnik za vsak termin. Ob preklopu na **Pretekli** ponastavi izbiro. Običajna tabela, obrazec za nov trening in trenerjev povzetek ostanejo v svoji sedanji veji.
- V filtriranem prikazu uporabi seznam `KarticaTreninga`, skupni `api` in `Stanje` oziroma `Obvestilo`. Kartici dodaj neobvezno možnost prikaza gumbov brez `mojaPrisotnost` za treninge, ki jih je strežnik vrnil s filtrom. Privzeti način rabe kartice na nadzorni plošči ohrani dosedanje vedenje. Ponovno uporabi obstoječi obrazec odsotnosti in `useOddaja`.
- Po uspešnem `PUT` odstrani odgovorjeni ID iz trenutnega prikaza in ponovno naloži filtrirani seznam. Če `PUT` vrne `409`, naj neobvezni povratni klic kartice preda napako strani. Stran ohrani obvestilo nad seznamom ter osveži rezultate. Druge napake ostanejo pri kartici oziroma ob ustreznem polju in omogočajo ponovni poskus.
- Stanje filtriranega prikaza omeji na to stran. Dovoli, da podatke ali napako spremeni le zadnja zahteva za aktivni pogled. Pri napaki ponudi gumb **Poskusi znova**. Besedilo za prazen seznam prikaži po uspešni prazni zahtevi. Ohrani ločene prikaze za nalaganje, napako in uspeh.

## Predvidene datoteke

| Datoteka | Poseg |
| --- | --- |
| `backend/src/modules/treningi/routes.ts` | Razširitev validacije in filtrirana veja obstoječe poti. |
| `backend/src/modules/treningi/skupno.ts` | Sestava tipiziranih pogojev Prisma za igralna članstva in odgovore, če je smiselna ločitev od handlerja. |
| `backend/src/common/datumi.ts` | Ozka pomožna funkcija za pretvorbo datuma članstva v trenutek lokalne polnoči v časovnem pasu kluba. |
| `frontend/src/pages/Treningi.tsx` | Preklop, nalaganje, prikaz kartic ter osveževanje in stanja napak. |
| `frontend/src/components/treningi.tsx` | Neobvezna podpora za odgovor brez vrstice in obvestilo strani ob `409`. |
| `backend/test/treningi-brez-odgovora.test.ts` | Novi integracijski preizkusi filtra in obstoječe oddaje odgovora. |
| `docs/07-pregled-projekta.md` | Po izvedbi dopolnitev uporabniškega pregleda in postopka preverjanja. |

Obstoječi `PUT`, skupni odjemalec API, tipi odziva ter registracija routerja zadoščajo. Shema Prisma, migracije, CI/CD in namestitev so zunaj obsega.

## Preverjanje sprejemnih kriterijev

Uporabi skill [write-tests](../../../.agents/skills/write-tests/SKILL.md). Integracijski testi naj uporabijo `ustvariAplikacijo`, Supertest ter `ustvariKlub`, `dodajClana`, `prijavljen` in `pocistiBazo` iz `backend/test/pomoc.ts`. Podatke pripravi v namenski testni bazi. Pri meji začetka nastavi testni čas brez čakanja in ga po preizkusu obnovi. Obnašanje vmesnika preveri prek Playwright MCP.

| Merilo | Načrt preizkusa |
| --- | --- |
| AC-01 | Supertest preveri točne ID-je, vrstni red, izključitev obeh oddanih odgovorov ter primer z več kot 100 neujemajočimi se treningi pred prvim ujemanjem. Playwright preveri vklop in izklop filtra. |
| AC-02 | Supertest preveri `NACRTOVAN`, `ODPOVEDAN` in `IZVEDEN` ter tri začetke tik pred, ob in po testnem času. |
| AC-03 | Supertest preveri drugo ekipo, drugo sezono, čas pred članstvom in po njem ter mejna dneva. Posebej preveri razliko med dnevom UTC in klubskim dnevom ter pretvorbo lokalne polnoči poleti in pozimi. |
| AC-04 | Supertest preveri mešane vloge, trenerja oziroma administratorja brez igralnega članstva, administratorja z igralnim članstvom in zahtevo brez seje. |
| AC-05 | Supertest preveri manjkajočo vrstico, odgovor soigralca, odsotnost zapisa po `GET`, nastanek natanko ene vrstice po `PUT` in izginotje iz naslednjega `GET`. Playwright preveri, da je gumb na kartici viden pred oddajo. |
| AC-06 | Supertest v ločenih primerih shrani `PRIDE` in `NE_PRIDE` ter preveri oba seznama. Playwright pri obeh odgovorih preveri odstranitev kartice in ohranjen filter. |
| AC-07 | Supertest preveri `200` z `[]` po zadnjem odgovoru. Playwright preveri točno besedilo praznega stanja. |
| AC-08 | Supertest preveri `400`, napako `polja.razlog` in stanje baze po odsotnosti brez razloga. Playwright preveri napako ob polju ter ločen primer napake pri nalaganju, ponovni poskus in uspešno obnovitev prikaza. |
| AC-09 | Supertest pripravi stanje po začetku in po odpovedi ter v obeh primerih preveri `409`, ohranjen odgovor in osvežen seznam. Playwright po odpovedi treninga prek ločene lokalne seje preveri, da pojasnilo ostane vidno tudi po odstranitvi kartice. |
| AC-10 | Supertest primerja običajen seznam brez parametra in s `false` ter preveri `400` za neveljaven filter oziroma kombinacijo s preteklim obdobjem. Playwright preveri odpovedano vrstico in ponastavitev filtra ob preklopu obdobja. Obstoječi testi US-07 preverijo običajni tok. |

### Playwright MCP

1. Zaženi lokalni frontend, backend in namensko lokalno bazo po [navodilih za MCP](../../playwright-mcp.md). Pripravi izolirane testne račune in treninge z različnimi statusi, odgovori, termini in prepoznavnimi lokacijami.
2. Obstoječi seznam orodij podpira navigacijo in branje posnetkov. Za interaktivni preizkus predlagam začasno razširitev seznama `mcp_servers.playwright.enabled_tools` samo za namensko sejo Codex z `browser_fill_form`, `browser_click` in `browser_select_option`. Ohrani vsa obstoječa orodja, omejitev na lokalne izvore in profil peskovnika. Repozitorijske nastavitve `.codex/` se s tem postopkom ne spreminjajo.
3. Prijavi lokalnega igralca, odpri `/treningi` z `browser_navigate` ter s `browser_click` vklopi filter. Uporabi `browser_snapshot` pred spremembo in po njej, `browser_wait_for` za končno stanje in `browser_network_requests` za filtrirani `GET`, `PUT` ter odzive `400` oziroma `409`. Za napako nalaganja začasno ustavi namenski lokalni backend, nato ga ponovno zaženi in preizkusi **Poskusi znova**. Poskusi preklop obdobja tudi med osveževanjem.
4. Zabeleži uporabljena orodja, vhodne pogoje in opažanja pri kriterijih. Zapri brskalnik z `browser_close`. Posnetki in dnevniki ostanejo v prezrti mapi ali zunaj repozitorija.

## Tveganja in arhitekturna skladnost

- Koledarske meje članstva in dejanski trenutek začetka sta različna pogoja. Interval za članstvo je vključujoč po dnevih in izključujoč na naslednji lokalni polnoči. Regresijski primer za `pogojVidnosti` preveri, da novi filter dostopa ne razširi.
- Omejitev pred filtrom bi skrila ujemajoče se treninge. Poizvedba naj zato uporabi vse pogoje pred `take`. Skupna poizvedba s seznamom članstev prepreči poizvedbo za vsak trening posebej.
- Med branjem in oddajo se lahko stanje treninga spremeni. Obstoječi `PUT` odloči, ali je oddaja dovoljena. Vmesnik po njem znova uskladi prikaz in ohrani pojasnilo konflikta.
- [ADR-0001](../../adr/0001-locen-frontend-in-backend.md) in [ADR-0002](../../adr/0002-modularni-monolit.md) utemeljujeta strežniško filtriranje znotraj obstoječega modula treningov. [ADR-0004](../../adr/0004-prisma-orm.md) in [podatkovni model](../../03-podatkovni-model.md) dajeta podlago za tipizirano delo z obstoječimi povezavami. [ADR-0005](../../adr/0005-streznicke-seje-namesto-jwt.md) določa sejo, obstoječi zaščiteni `PUT` pa ohrani zaščito CSRF in pravila [US-07](../../05-uporabniske-zgodbe.md#us-07--potrjevanje-udeležbe-na-treningu).

Na koncu zaženi `npm run lint`, `npm --prefix frontend test` in `npm --prefix backend test` po [AGENTS.md](../../../AGENTS.md). Zabeleži rezultate in uporabljena skilla.

## Dopolnitev po končnem pregledu

- `frontend/src/pages/TreningPodrobnosti.tsx` prikaže že oddani lastni odgovor prek obstoječe kartice. Tako je AC-06 dosegljiv tudi pri treningu zunaj prvih osmih aktivnosti na nadzorni plošči. Pri preverjanju v brskalniku pripravi osem zgodnejših aktivnosti in spremeni odgovor na deveti trening prek podrobnosti.
- `backend/src/modules/treningi/udelezba.ts` pred zapisom preveri igralno članstvo za ekipo, sezono in dan treninga. Pogodba `PUT` in priprava manjkajočih evidenc ostaneta enaki. Regresijski test AC-03/04 simulira odvzem igralne vloge po nastanku evidence in preveri `403` ter ohranitev shranjenega odgovora.
