import { Router } from 'express';
import { z } from 'zod';
import { niNajdeno, prepovedano } from '../../common/errors.js';
import { asinh, idIzPoti, zBesedilo } from '../../common/http.js';
import { trenutni, zahtevajAdministratorja } from '../../common/pravice.js';
import { prisma } from '../../common/prisma.js';
import { poPriimku } from '../../common/razvrsti.js';
import { profilUporabnika } from '../auth/profil.js';

export const uporabnikiRouter = Router();

const imeProfilaShema = z.object({ ime: zBesedilo(1, 50), priimek: zBesedilo(1, 50) }).strict();

// Seznam uporabnikov za izbiro pri dodajanju v ekipo (samo administrator).
uporabnikiRouter.get(
  '/',
  zahtevajAdministratorja,
  asinh(async (_req, res) => {
    const uporabniki = await prisma.uporabnik.findMany({
      select: { id: true, ime: true, priimek: true, ePosta: true, jeAdministrator: true },
    });
    res.json(uporabniki.sort(poPriimku));
  }),
);

uporabnikiRouter.patch(
  '/jaz',
  asinh(async (req, res) => {
    const { id } = trenutni(req);
    const data = imeProfilaShema.parse(req.body);
    await prisma.uporabnik.update({ where: { id }, data });
    const profil = await profilUporabnika(id);
    if (!profil) throw niNajdeno('Uporabnik');
    res.json(profil);
  }),
);

// Profil z vsemi članstvi: uporabnik vidi svojega, administrator vse (US-03, AC 3).
uporabnikiRouter.get(
  '/:id',
  asinh(async (req, res) => {
    const id = idIzPoti(req);
    const jaz = trenutni(req);
    if (jaz.id !== id && !jaz.jeAdministrator) throw prepovedano();
    const profil = await profilUporabnika(id);
    if (!profil) throw niNajdeno('Uporabnik');
    res.json(profil);
  }),
);
