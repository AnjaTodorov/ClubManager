import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { ustvariApi } from './api.ts';

const id = z.number().int().positive().max(2_147_483_647);
const ekipa = z.object({ id, naziv: z.string() });
const treningi = z.array(z.object({ id, ekipa, zacetek: z.string(), konec: z.string(), lokacija: z.string(), status: z.string() }));
const tekme = z.array(z.object({ id, ekipa, datumInUra: z.string(), lokacija: z.string(), status: z.string() }));
const odziv = z.object({ prijavljenaPrisotnost: z.enum(['PRIDE', 'NE_PRIDE']) });
const filtri = z.strictObject({ ekipaId: id.optional() });
const razlog = z.enum(['BOLEZEN', 'POSKODBA', 'SOLA_SLUZBA', 'DRUGO']);
const odgovor = z.discriminatedUnion('odgovor', [
  z.strictObject({ treningId: id, odgovor: z.literal('PRIDE') }),
  z.strictObject({ treningId: id, odgovor: z.literal('NE_PRIDE'), razlog }),
]);

function rezultat(podatki: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(podatki) }] };
}

const api = ustvariApi();
serveStdio(() => {
  const server = new McpServer({ name: 'clubmanager', version: '0.1.0' });
  server.registerTool('seznam_treningov', {
    description: 'Prikaže prihajajoče treninge, vidne namenskemu računu. Po želji filtriraj po ekipi ali po odprtih odgovorih igralca.',
    inputSchema: filtri.extend({ samoBrezOdgovora: z.boolean().optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ ekipaId, samoBrezOdgovora }) => {
    const query = new URLSearchParams({ obdobje: 'prihajajoci' });
    if (ekipaId) query.set('ekipaId', String(ekipaId));
    if (samoBrezOdgovora) query.set('brezMojegaOdgovora', 'true');
    return rezultat(treningi.parse(await api.preberi(`/treningi?${query}`)));
  });

  server.registerTool('seznam_tekem', {
    description: 'Prikaže prihajajoče tekme, vidne namenskemu računu, z možnostjo omejitve na eno ekipo.',
    inputSchema: filtri,
    annotations: { readOnlyHint: true },
  }, async ({ ekipaId }) => {
    const query = new URLSearchParams({ obdobje: 'prihajajoce' });
    if (ekipaId) query.set('ekipaId', String(ekipaId));
    return rezultat(tekme.parse(await api.preberi(`/tekme?${query}`)));
  });

  server.registerTool('odgovori_na_trening', {
    description: 'Odda odgovor na trening v imenu namenskega igralca. Uporabi samo ob izrecni zahtevi uporabnika. Za NE_PRIDE je potreben razlog.',
    inputSchema: odgovor,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  }, async ({ treningId, ...telo }) => rezultat({ treningId, ...odziv.parse(await api.odgovori(treningId, telo)) }));

  const uri = 'clubmanager://vodnik/udelezba';
  server.registerResource('vodnik-udelezba', uri, {
    description: 'Povezava med razporedom, članstvi in odgovorom na trening.', mimeType: 'text/markdown',
  }, () => ({ contents: [{ uri, mimeType: 'text/markdown', text: [
    '# Udeležba na treningu',
    'Trening pripada ekipi in sezoni. Za oddajo odgovora potrebuješ ID treninga iz orodja seznam_treningov.',
    'Namenski uporabnik mora imeti veljavno članstvo z vlogo IGRALEC na dan treninga. Odgovori lahko samo zase in samo pred začetkom načrtovanega treninga.',
    'Za odsotnost je obvezen razlog. Filter samoBrezOdgovora pokaže še neodgovorjene treninge. Ob uspešni oddaji trening izgine iz tega prikaza.',
  ].join('\n\n') }] }));
  return server;
});
