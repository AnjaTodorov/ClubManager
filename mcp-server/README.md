# ClubManager MCP

Lokalni strežnik uporablja uradni TypeScript SDK za MCP (`@modelcontextprotocol/server` 2.4.0) in transport stdio. Kliče REST API ClubManagerja. Za avtentikacijo uporabi namenski račun brez administratorskih pravic in sejni piškotek, ki je shranjen samo v pomnilniku strežnika. Pred zapisom backend preveri članstvo in rok za oddajo. [Uradni TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

## Priprava in zagon

1. Zaženi lokalni ClubManager po [AGENTS.md](../AGENTS.md) na namenski razvojni ali testni bazi. Kot lokalni administrator prek strani **Povabila** povabi namenski račun, izberi ustrezno ekipo in sezono ter vlogo **Igralec**. Povabilo odpri prek lokalnega Mailpita in dokončaj registracijo. Račun ne potrebuje administratorskih pravic.
2. Uporabi Node.js 24 ali novejši. Iz korena repozitorija namesti odvisnosti in zaženi Codex iz istega terminala, v katerem nastaviš okoljske spremenljivke. Primer za PowerShell:

   ```powershell
   npm.cmd --prefix mcp-server ci
   $env:CLUBMANAGER_MCP_API_URL = 'http://127.0.0.1:3000/api'
   $env:CLUBMANAGER_MCP_EMAIL = Read-Host 'E-pošta namenskega igralca'
   $clubGeslo = Read-Host 'Geslo namenskega igralca' -AsSecureString
   $env:CLUBMANAGER_MCP_PASSWORD = [pscredential]::new($env:CLUBMANAGER_MCP_EMAIL, $clubGeslo).GetNetworkCredential().Password
   codex
   ```

3. Potrdi zaupanje projektu, če ga Codex zahteva. V novi seji odpri `/mcp` in poišči strežnik `clubmanager`. Codex sam zažene `node mcp-server/src/server.ts`. Za strežnik je na voljo tudi ukaz `npm --prefix mcp-server start`, ki čaka na sporočila MCP na standardnem vhodu.

Konfiguracija [.codex/config.toml](../.codex/config.toml) vsebuje imena okoljskih spremenljivk. Podatke vnesi samo v lokalno okolje. Dovoljeni so lokalni HTTP naslovi s potjo `/api`, preusmeritve pa so zavrnjene. Po koncu zapri sejo in počisti spremenljivke `CLUBMANAGER_MCP_*` iz terminala.

## Orodja in vir

| Orodje | Argumenti | Učinek |
| --- | --- | --- |
| `seznam_treningov` | Neobvezna `ekipaId` (pozitivno celo število) in `samoBrezOdgovora` (boolean). | Prebere prihajajoče treninge, vidne računu. |
| `seznam_tekem` | Neobvezen `ekipaId` (pozitivno celo število). | Prebere prihajajoče tekme, vidne računu. |
| `odgovori_na_trening` | `treningId` (pozitivno celo število) in `odgovor` (`PRIDE` ali `NE_PRIDE`). Za `NE_PRIDE` dodaj `razlog` (`BOLEZEN`, `POSKODBA`, `SOLA_SLUZBA` ali `DRUGO`). | Shrani lastni odgovor namenskega igralca. ID uporabnika določi prijava. |

Vir `clubmanager://vodnik/udelezba` pojasnjuje povezavo med članstvom, razporedom in oddajo odgovora. Sheme Zod preverijo argumente, rezultat branja pa vsebuje samo polja razporeda, ki jih orodje potrebuje.

## Primer zahteve agentu

> Na lokalnih testnih podatkih mi poišči prihajajoči trening brez odgovora, ki je na lokaciji »Pomožno igrišče«. Če je zadetek natanko en, v imenu namenskega igralca oddaj »Pridem« in z novim branjem potrdi, da je trening izginil iz seznama brez odgovora.

Agent naj najprej pokliče `seznam_treningov` z `samoBrezOdgovora: true`, nato `odgovori_na_trening` za najdeni ID in na koncu ponovi branje.

## Rezultat lokalnega preverjanja

Codex CLI 0.172.0 je odkril tri orodja in prebral vir `clubmanager://vodnik/udelezba`. Na ločeni lokalni bazi je namenski igralec s `seznam_treningov` našel en trening, `odgovori_na_trening` je zavrnil odsotnost brez razloga in nato uspešno shranil `PRIDE`. Ponovno branje s filtrom `samoBrezOdgovora` je vrnilo prazen seznam. `seznam_tekem` je vrnil pričakovan prazen seznam, saj preizkusna baza ni vsebovala tekem.
