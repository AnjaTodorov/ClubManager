import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ustvariAplikacijo } from '../src/app.js';
import { prisma } from '../src/common/prisma.js';
import { E_ADMIN, E_IGRALEC, GESLO, odjemalec, pocistiBazo, prijavljen, ustvariKlub } from './pomoc.js';

const app = ustvariAplikacijo();
const pot = '/api/uporabniki/jaz';
const ime = { ime: 'Živa', priimek: 'Černe' };

describe('Urejanje lastnega imena', () => {
  let klub: Awaited<ReturnType<typeof ustvariKlub>>;

  beforeEach(async () => {
    await pocistiBazo();
    klub = await ustvariKlub(1);
  });

  it('AC-01: shrani ime brez zunanjih presledkov in ohrani članstva', async () => {
    const igralec = await prijavljen(app, E_IGRALEC);
    const pred = await igralec.get('/api/auth/jaz').expect(200);
    const odgovor = await igralec.patch(pot).send({ ime: '  Živa ', priimek: ' Černe  ' }).expect(200);
    expect(odgovor.body).toEqual({ ...pred.body, ...ime });
    expect((await igralec.get('/api/auth/jaz').expect(200)).body).toEqual(odgovor.body);
    expect(await prisma.uporabnik.findUnique({ where: { id: klub.igralci[0].id } })).toEqual({ ...klub.igralci[0], ...ime });
  });

  it('AC-02: neveljavni imeni vrneta napaki polj brez zapisa', async () => {
    const igralec = await prijavljen(app, E_IGRALEC);
    const odgovor = await igralec.patch(pot).send({ ime: '   ', priimek: 'a'.repeat(51) }).expect(400);
    expect(odgovor.body.polja).toEqual({ ime: 'Polje je obvezno', priimek: 'Dovoljenih je največ 50 znakov' });
    expect(await prisma.uporabnik.findUnique({ where: { id: klub.igralci[0].id } })).toEqual(klub.igralci[0]);
  });

  it('AC-03: administrator lahko vidi drug profil in spreminja samo ime svojega računa', async () => {
    const admin = await prijavljen(app, E_ADMIN);
    const tujProfil = '/api/uporabniki/' + klub.igralci[0].id;
    const pred = await admin.get(tujProfil).expect(200);
    await admin.patch(tujProfil).send(ime).expect(404);
    const odgovor = await admin.patch(pot).send(ime).expect(200);
    expect(odgovor.body).toMatchObject({ id: klub.admin.id, ...ime, jeAdministrator: true });
    expect((await admin.get(tujProfil).expect(200)).body).toEqual(pred.body);
  });

  it('AC-04: zavrne manjkajočo sejo in dodatna polja', async () => {
    await odjemalec(app).patch(pot).send(ime).expect(401);
    const igralec = await prijavljen(app, E_IGRALEC);
    const odgovor = await igralec.patch(pot).send({ ...ime, uporabnikId: klub.admin.id, ePosta: E_ADMIN, jeAdministrator: true }).expect(400);
    expect(odgovor.body.polja).toHaveProperty('_');
    expect(await prisma.uporabnik.findUnique({ where: { id: klub.igralci[0].id } })).toEqual(klub.igralci[0]);
    expect(await prisma.uporabnik.findUnique({ where: { id: klub.admin.id } })).toEqual(klub.admin);
  });

  it('zahteva obstoječo glavo za zaščito pred CSRF', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/prijava').set('X-Requested-With', 'ClubManager').send({ ePosta: E_IGRALEC, geslo: GESLO }).expect(200);
    await agent.patch(pot).send(ime).expect(403);
    expect(await prisma.uporabnik.findUnique({ where: { id: klub.igralci[0].id } })).toEqual(klub.igralci[0]);
  });
});
