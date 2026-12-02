# Treningi brez mojega odgovora

## Uporabniška zgodba

Kot igralec želim na seznamu treningov videti samo prihajajoče treninge, pri katerih še nisem odgovoril, da pravočasno potrdim udeležbo ali javim odsotnost.

## Namen in poslovna vrednost

Igralec na enem mestu najde treninge, pri katerih se od njega še pričakuje odgovor. Tako mu ni treba pregledovati celotnega razporeda, trener pa prej dobi podatke za načrtovanje udeležbe. Funkcionalnost dopolnjuje [US-07](../../05-uporabniske-zgodbe.md#us-07--potrjevanje-udeležbe-na-treningu) z namenskim prikazom na strani **Treningi**.

## Funkcionalne zahteve

1. Na strani **Treningi** je v pogledu **Prihajajoči** na voljo filter **Brez mojega odgovora**. Privzeto je izklopljen. Ob preklopu na **Pretekli** se izklopi. Z izklopom se vrne običajni prikaz prihajajočih treningov.
2. Strežnik določi uporabnika iz veljavne seje in sestavi filtrirani seznam. Trening je vključen samo, če izpolnjuje vsa pravila upravičenosti spodaj. Rezultati so urejeni od najbližjega začetka naprej. Če je število rezultatov omejeno, se omejitev uporabi na ujemajočih se treningih.
3. Igralec lahko na prikazanem treningu odda **Pridem** ali **Ne pridem** po obstoječih pravilih US-07. Pri odsotnosti je razlog obvezen, komentar pa neobvezen in omejen na 200 znakov.
4. Po uspešnem shranjevanju katerega koli od obeh odgovorov trening izgine iz filtriranega seznama. Filter ostane vklopljen. Odgovor je še vedno razviden v obstoječem toku za udeležbo in ga lahko igralec spremeni do začetka treninga.
5. Če uspešna zahteva ne vrne nobenega treninga, se izpiše »Ni prihajajočih treningov brez vašega odgovora.« Med nalaganjem je prikazano stanje nalaganja. Napaka pri nalaganju se prikaže kot napaka z možnostjo ponovnega nalaganja.
6. Ob neuspešni oddaji se prikaže napaka. Če je odgovor še mogoče oddati, trening ostane na seznamu in igralec lahko poskusi znova. Če je bil trening medtem odpovedan ali se je že začel, se poleg pojasnila osveži seznam, da trening izgine.

## Pravila upravičenosti

| Vidik | Pravilo |
| --- | --- |
| Seja in vidnost | Zahteva brez veljavne seje vrne `401`. Filtrirani seznam upošteva obstoječa pravila vidnosti treningov in prikaže samo čakajoče odgovore prijavljenega uporabnika. |
| Ekipa, sezona in vloga | Uporabnik ima vlogo `IGRALEC` v članstvu za isto ekipo in sezono kot trening. Druga vloga, vključno s klubskim administratorjem, sama po sebi ne zadošča. Uporabnik z več vlogami dobi treninge iz članstev, v katerih je upravičen kot igralec. |
| Veljavnost članstva | Na koledarski dan začetka treninga v časovnem pasu kluba (`Europe/Ljubljana`) je datum pridružitve na ta dan ali prej, datum odhoda pa je prazen, na ta dan ali kasneje. |
| Status in začetek | Trening ima status `NACRTOVAN`, njegov `zacetek` pa je strogo v prihodnosti glede na čas strežnika. Ob točnem času začetka že ne ustreza filtru, tudi če še poteka. Odpovedani in izvedeni treningi so izključeni. |
| Odgovor igralca | Vrstica `Prisotnost` za par `treningId` in `igralecId` ima `prijavljenaPrisotnost = NI_ODGOVORA` ali še ne obstaja. `PRIDE` in `NE_PRIDE` pomenita oddan odgovor. Vrstice drugih igralcev in dejanska prisotnost ne vplivajo na ta filter. |
| Manjkajoča evidenca | Samo branje filtriranega seznama ne ustvari vrstice `Prisotnost`. Upravičen igralec lahko kljub manjkajoči vrstici odda odgovor. Obstoječi postopek iz US-07 pripravi manjkajočo evidenco in shrani odgovor. |

## Sprejemni kriteriji (Given–When–Then)

| ID | Podano (Given) | Ko (When) | Potem (Then) |
| --- | --- | --- | --- |
| AC-01 | Igralec ima dva vidna načrtovana prihodnja treninga brez odgovora z različnima terminoma in trening, na katerega je že odgovoril. | V pogledu **Prihajajoči** vklopi filter. | Prikažeta se natanko oba treninga brez odgovora, najzgodnejši prvi. Po izklopu se znova vidi tudi trening z odgovorom. |
| AC-02 | Za igralca obstajajo načrtovan prihodnji trening, odpovedan prihodnji trening, izveden trening in načrtovan trening, ki se je pravkar začel. Na nobenega še ni odgovoril. | Naloži filtrirani seznam. | Vrne se samo načrtovan prihodnji trening. |
| AC-03 | Igralec ima veljavno članstvo za eno ekipo in sezono. Obstajajo tudi treningi druge ekipe, druge sezone in zunaj datumov njegovega članstva. | Naloži filtrirani seznam. | Prikažejo se samo upravičeni treningi njegove ekipe in sezone. Za trening na dan pridružitve ali odhoda velja vključujoča meja članstva, ob upoštevanju obstoječe vidnosti. |
| AC-04 | Prijavljeni uporabnik je v eni ekipi samo trener, v drugi pa igralec. Drug prijavljeni uporabnik je administrator brez igralnega članstva. | Vsak naloži svoj filtrirani seznam. | Prvi dobi samo upravičene treninge ekipe, v kateri igra. Drugi dobi prazen seznam. Zahteva brez seje vrne `401`. |
| AC-05 | Za upravičenega igralca vrstica `Prisotnost` še ne obstaja, soigralec pa je za isti trening že odgovoril. | Igralec naloži seznam in nato uspešno odda odgovor. | Trening se najprej prikaže z možnostjo odgovora, pri branju vrstica ostane odsotna, po oddaji pa ima igralec eno vrstico s shranjenim odgovorom in trening izgine iz seznama. |
| AC-06 | Upravičeni igralec ima na filtriranem seznamu trening z `NI_ODGOVORA`. | Uspešno odda **Pridem** ali v ločenem preizkusu **Ne pridem** z veljavnim razlogom. | Shrani se ustrezni odgovor, trening takoj izgine iz filtriranega prikaza, filter ostane vklopljen in trening je v običajnem razporedu še vedno dostopen. |
| AC-07 | Igralec po uspešnem odgovoru nima več ustreznih treningov. | Filtrirani seznam se osveži. | Prikaže se »Ni prihajajočih treningov brez vašega odgovora.« |
| AC-08 | Nalaganje seznama ne uspe ali igralec poskuša oddati odsotnost brez razloga. | Vmesnik prejme napako pri nalaganju oziroma oddaji. | Pri nalaganju prikaže napako in možnost ponovnega nalaganja. Pri neveljavnem odgovoru prikaže napako ob polju, trening ostane na seznamu in odgovor se ne shrani. |
| AC-09 | Po prikazu seznama se začne trening ali ga trener odpove. | Igralec poskusi oddati odgovor iz še odprtega prikaza. | Obstoječi API oddajo zavrne s `409`, odgovor ostane nespremenjen, vmesnik pokaže razlog in po osvežitvi trening izgine iz filtra. |
| AC-10 | Običajni razpored vsebuje trening z odgovorom in odpovedan trening. | Uporabnik odpre privzeti pogled brez filtra, nato preklopi na **Pretekli** in nazaj. | Običajni razpored ohrani dosedanji prikaz in oznako odpovedi. Pretekli treningi ostanejo dostopni, filter pa je po vrnitvi izklopljen. |

## Obseg in skladnost

- Funkcionalnost zajema filter na strani **Treningi**, strežniško preverjanje upravičenosti in oddajo odgovora iz filtriranega prikaza. Nadzorna plošča, običajni prihajajoči in pretekli razpored, urejanje treningov, trenerjev povzetek prijav in evidentiranje dejanske prisotnosti ohranijo dosedanje vedenje.
- Vir podatkov so obstoječi `Trening`, `ClanstvoVEkipi`, `VlogaClana` in `Prisotnost`. [Podatkovni model](../../03-podatkovni-model.md), [ADR-0001](../../adr/0001-locen-frontend-in-backend.md), [ADR-0002](../../adr/0002-modularni-monolit.md), [ADR-0004](../../adr/0004-prisma-orm.md) in [ADR-0005](../../adr/0005-streznicke-seje-namesto-jwt.md) določajo obstoječo ločitev odgovornosti, modularni backend, dostop prek Prisme in strežniško sejo.
- Iz obsega so izključeni obvestila, spreminjanje članstev ter spremembe podatkovne sheme, migracij, nastavitev CI/CD in namestitve.
