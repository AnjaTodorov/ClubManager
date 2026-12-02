import type { Prisma } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ustvariAplikacijo } from '../src/app.js';
import { polnocKluba } from '../src/common/datumi.js';
import { prisma } from '../src/common/prisma.js';
import { dodajClana, E_ADMIN, E_IGRALEC, E_TRENER, odjemalec, pocistiBazo, prijavljen, ustvariKlub } from './pomoc.js';

const app = ustvariAplikacijo();
const filter = '/api/treningi?brezMojegaOdgovora=true';
const zdaj = new Date('2026-07-14T12:00:00Z');
const cas = (ure: number) => new Date(zdaj.getTime() + ure * 3_600_000);

describe('Treningi brez mojega odgovora', () => {
  let klub: Awaited<ReturnType<typeof ustvariKlub>>;
  let igralecId: number;

  function podatkiTreninga(zacetek: Date, dodatno: Partial<Prisma.TreningCreateManyInput> = {}): Prisma.TreningCreateManyInput {
    return { ekipaId: klub.ekipa.id, sezonaId: klub.sezona.id, zacetek, konec: new Date(zacetek.getTime() + 3_600_000), lokacija: 'Igrišče', ...dodatno };
  }

  const trening = (zacetek: Date, dodatno?: Partial<Prisma.TreningCreateManyInput>) =>
    prisma.trening.create({ data: podatkiTreninga(zacetek, dodatno) });
  const potUdelezbe = (id: number) => `/api/treningi/${id}/udelezba/${igralecId}`;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(zdaj);
    await pocistiBazo();
    klub = await ustvariKlub(2);
    igralecId = klub.igralci[0].id;
  });

  afterEach(() => vi.useRealTimers());

  it('AC-01: izloči oba oddana odgovora in razvrsti ujemanja', async () => {
    const pozni = await trening(cas(4));
    const zgodnji = await trening(cas(3));
    const potrjen = await trening(cas(1));
    const odsoten = await trening(cas(2));
    await prisma.prisotnost.createMany({ data: [
      { treningId: potrjen.id, igralecId, prijavljenaPrisotnost: 'PRIDE' },
      { treningId: odsoten.id, igralecId, prijavljenaPrisotnost: 'NE_PRIDE' },
      { treningId: zgodnji.id, igralecId, prijavljenaPrisotnost: 'NI_ODGOVORA' },
    ] });
    const igralec = await prijavljen(app, E_IGRALEC);
    const rezultat = await igralec.get(filter).expect(200);
    expect(rezultat.body.map((t: { id: number }) => t.id)).toEqual([zgodnji.id, pozni.id]);
    expect((await igralec.get(`${filter}&ekipaId=${klub.drugaEkipa.id}`).expect(200)).body).toEqual([]);
  });

  it('AC-01: uporabi omejitev šele po filtriranju', async () => {
    await prisma.trening.createMany({ data: Array.from({ length: 101 }, () => podatkiTreninga(cas(1), { status: 'ODPOVEDAN' })) });
    const pozni = await trening(cas(2));
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: pozni.id }]);
  });

  it('AC-02: uporabi status in strogo mejo začetka', async () => {
    await prisma.trening.createMany({ data: [
      podatkiTreninga(cas(1), { status: 'ODPOVEDAN' }),
      podatkiTreninga(cas(1), { status: 'IZVEDEN' }),
      podatkiTreninga(new Date(zdaj.getTime() - 1)),
      podatkiTreninga(zdaj),
    ] });
    const prihodnji = await trening(new Date(zdaj.getTime() + 1));
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: prihodnji.id }]);
  });

  it('AC-03: zahteva isto ekipo in sezono ter ohrani presek klubskih in UTC mej članstva', async () => {
    const pridruzitev = new Date('2026-07-16T00:00:00Z');
    const odhod = new Date('2026-07-17T00:00:00Z');
    await prisma.clanstvoVEkipi.updateMany({ where: { uporabnikId: igralecId }, data: { datumPridruzitve: pridruzitev, datumOdhoda: odhod } });
    const naslednja = await prisma.sezona.create({ data: { naziv: 'Naslednja', datumZacetka: new Date('2027-07-01'), datumKonca: new Date('2028-06-30') } });
    await prisma.trening.createMany({ data: [
      podatkiTreninga(cas(24), { ekipaId: klub.drugaEkipa.id }),
      podatkiTreninga(new Date('2027-07-04T12:00:00Z'), { sezonaId: naslednja.id }),
      podatkiTreninga(new Date('2026-07-15T21:59:59Z')),
      podatkiTreninga(new Date('2026-07-15T22:00:00Z')),
      podatkiTreninga(new Date('2026-07-17T22:00:00Z')),
    ] });
    const prviDan = await trening(new Date('2026-07-16T00:00:00Z'));
    const zadnjiDan = await trening(new Date('2026-07-17T21:59:59Z'));
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: prviDan.id }, { id: zadnjiDan.id }]);
  });

  it('AC-03: lokalno polnoč določi glede na zimski in poletni odmik, tudi na dan menjave ure', () => {
    expect(polnocKluba(new Date('2026-01-16')).toISOString()).toBe('2026-01-15T23:00:00.000Z');
    expect(polnocKluba(new Date('2026-07-16')).toISOString()).toBe('2026-07-15T22:00:00.000Z');
    expect(polnocKluba(new Date('2026-03-29')).toISOString()).toBe('2026-03-28T23:00:00.000Z');
    expect(polnocKluba(new Date('2026-10-25')).toISOString()).toBe('2026-10-24T22:00:00.000Z');
  });

  it('AC-04: seja je obvezna in druge vloge ne nadomestijo igralnega članstva', async () => {
    const moj = await trening(cas(1));
    const drugi = await trening(cas(2), { ekipaId: klub.drugaEkipa.id });
    await dodajClana(igralecId, klub.drugaEkipa.id, klub.sezona.id, ['TRENER']);
    const igralec = await prijavljen(app, E_IGRALEC);
    const admin = await prijavljen(app, E_ADMIN);
    const trener = await prijavljen(app, E_TRENER);
    await odjemalec(app).get(filter).expect(401);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: moj.id }]);
    expect((await trener.get(filter).expect(200)).body).toEqual([]);
    expect((await admin.get(filter).expect(200)).body).toEqual([]);
    await dodajClana(klub.admin.id, klub.drugaEkipa.id, klub.sezona.id, ['IGRALEC']);
    expect((await admin.get(filter).expect(200)).body).toMatchObject([{ id: drugi.id }]);
  });

  it('AC-05: branje ne ustvari manjkajoče evidence, odgovor soigralca pa ne skrije treninga', async () => {
    const t = await trening(cas(1));
    await prisma.prisotnost.create({ data: { treningId: t.id, igralecId: klub.igralci[1].id, prijavljenaPrisotnost: 'PRIDE' } });
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: t.id, mojaPrisotnost: null }]);
    expect(await prisma.prisotnost.count({ where: { treningId: t.id, igralecId } })).toBe(0);
    await igralec.put(potUdelezbe(t.id)).send({ odgovor: 'PRIDE' }).expect(200);
    expect(await prisma.prisotnost.findMany({ where: { treningId: t.id, igralecId } })).toMatchObject([{ prijavljenaPrisotnost: 'PRIDE' }]);
    expect((await igralec.get(filter).expect(200)).body).toEqual([]);
  });

  it('AC-03/04: stara evidenca po odvzemu igralne vloge ne dovoli oddaje', async () => {
    const t = await trening(cas(1));
    await prisma.prisotnost.create({ data: { treningId: t.id, igralecId, prijavljenaPrisotnost: 'PRIDE' } });
    const clanstvo = await prisma.clanstvoVEkipi.findFirstOrThrow({ where: { uporabnikId: igralecId } });
    await prisma.vlogaClana.updateMany({ where: { clanstvoId: clanstvo.id }, data: { vloga: 'TRENER' } });
    const uporabnik = await prijavljen(app, E_IGRALEC);
    await uporabnik.get(`/api/treningi/${t.id}`).expect(200);
    await uporabnik.put(potUdelezbe(t.id)).send({ odgovor: 'NE_PRIDE', razlog: 'BOLEZEN' }).expect(403);
    expect(await prisma.prisotnost.findFirst({ where: { treningId: t.id, igralecId } })).toMatchObject({ prijavljenaPrisotnost: 'PRIDE' });
  });

  it.each([{ odgovor: 'PRIDE' }, { odgovor: 'NE_PRIDE', razlog: 'BOLEZEN' }])('AC-06/07: po $odgovor ostane trening dostopen v običajnem razporedu', async (telo) => {
    const t = await trening(cas(1));
    await prisma.prisotnost.create({ data: { treningId: t.id, igralecId } });
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: t.id }]);
    await igralec.put(potUdelezbe(t.id)).send(telo).expect(200);
    expect((await igralec.get(filter).expect(200)).body).toEqual([]);
    expect((await igralec.get('/api/treningi').expect(200)).body).toMatchObject([{ id: t.id, mojaPrisotnost: { prijavljenaPrisotnost: telo.odgovor } }]);
  });

  it('AC-08: pri odsotnosti brez razloga vrne napako polja in ne shrani odgovora', async () => {
    const t = await trening(cas(1));
    await prisma.prisotnost.create({ data: { treningId: t.id, igralecId } });
    const igralec = await prijavljen(app, E_IGRALEC);
    const napaka = await igralec.put(potUdelezbe(t.id)).send({ odgovor: 'NE_PRIDE' }).expect(400);
    expect(napaka.body.polja.razlog).toBe('Izberite razlog odsotnosti');
    expect(await prisma.prisotnost.findFirst({ where: { treningId: t.id, igralecId } })).toMatchObject({ prijavljenaPrisotnost: 'NI_ODGOVORA' });
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: t.id }]);
  });

  it.each(['začetek', 'odpoved'])('AC-09: med ogledom in oddajo nastopi %s', async (sprememba) => {
    const t = await trening(cas(1));
    await prisma.prisotnost.create({ data: { treningId: t.id, igralecId } });
    const igralec = await prijavljen(app, E_IGRALEC);
    expect((await igralec.get(filter).expect(200)).body).toMatchObject([{ id: t.id }]);
    await prisma.trening.update({ where: { id: t.id }, data: sprememba === 'odpoved' ? { status: 'ODPOVEDAN' } : { zacetek: zdaj } });
    await igralec.put(potUdelezbe(t.id)).send({ odgovor: 'PRIDE' }).expect(409);
    expect(await prisma.prisotnost.findFirst({ where: { treningId: t.id, igralecId } })).toMatchObject({ prijavljenaPrisotnost: 'NI_ODGOVORA' });
    expect((await igralec.get(filter).expect(200)).body).toEqual([]);
  });

  it('AC-10: ohrani običajni razpored ter zavrne nedovoljene parametre', async () => {
    const odpovedan = await trening(cas(1), { status: 'ODPOVEDAN' });
    const pretekli = await trening(cas(-2));
    const igralec = await prijavljen(app, E_IGRALEC);
    const obicajni = await igralec.get('/api/treningi').expect(200);
    expect(obicajni.body).toMatchObject([{ id: odpovedan.id, status: 'ODPOVEDAN' }]);
    expect((await igralec.get('/api/treningi?brezMojegaOdgovora=false').expect(200)).body).toEqual(obicajni.body);
    expect((await igralec.get('/api/treningi?obdobje=pretekli').expect(200)).body).toMatchObject([{ id: pretekli.id }]);
    for (const pot of ['/api/treningi?brezMojegaOdgovora=1', `${filter}&obdobje=pretekli`]) {
      expect((await igralec.get(pot).expect(400)).body.polja.brezMojegaOdgovora).toBeTypeOf('string');
    }
  });
});
