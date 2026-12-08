# Urejanje lastnega imena

Kot prijavljeni član kluba želim na svojem profilu popraviti ime in priimek, da se moje pravilno ime prikaže v aplikaciji.

## Zahteve in sprejemni kriteriji

| Merilo | Podano | Ko | Potem |
| --- | --- | --- | --- |
| AC-01 | Član je prijavljen in gleda svoj profil. | Shrani veljavno ime in priimek s šumniki in zunanjimi presledki. | Profil in meni prikažeta novo ime brez zunanjih presledkov. Ime ostane enako po ponovnem nalaganju. |
| AC-02 | Član ureja svoj profil. | Pošlje prazno ime ali vrednost, daljšo od 50 znakov. | API vrne `400` in napako pri ustreznem polju. Stari vrednosti ostaneta shranjeni. |
| AC-03 | Administrator ima pravico pogledati profil druge osebe. | Odpre njen profil. | Obrazec za spremembo imena je na voljo samo na njegovem lastnem profilu. API izbere račun iz seje. |
| AC-04 | Zahteva nima veljavne seje ali vsebuje dodatno polje, kot je `uporabnikId`, `ePosta` ali `jeAdministrator`. | Odjemalec pokliče spremembo imena. | Zahteva brez seje vrne `401`, dodatna polja vrnejo `400`. Noben profil se ne spremeni. |

Sprememba je omejena na `ime` in `priimek` v obstoječem modelu `Uporabnik`. E-pošta, geslo, vloge, članstva in način prijave ostanejo enaki. Migracije in spremembe namestitve niso potrebne.
