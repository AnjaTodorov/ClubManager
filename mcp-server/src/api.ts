import process from 'node:process';
import { z } from 'zod';

interface Seja {
  id: number;
  piskotek: string;
}

const prijavaShema = z.object({ id: z.number().int().positive(), jeAdministrator: z.literal(false) });
const nastavitveShema = z.object({
  CLUBMANAGER_MCP_API_URL: z.url().default('http://127.0.0.1:3000/api'),
  CLUBMANAGER_MCP_EMAIL: z.email(),
  CLUBMANAGER_MCP_PASSWORD: z.string().min(1),
});

export function ustvariApi() {
  const nastavitve = nastavitveShema.safeParse(process.env);
  if (!nastavitve.success) throw new Error('Preverite okoljske spremenljivke CLUBMANAGER_MCP_* po navodilih README.');
  const { CLUBMANAGER_MCP_API_URL, CLUBMANAGER_MCP_EMAIL, CLUBMANAGER_MCP_PASSWORD } = nastavitve.data;
  const osnova = new URL(CLUBMANAGER_MCP_API_URL);
  if (osnova.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(osnova.hostname) ||
      osnova.pathname !== '/api' || osnova.username || osnova.password || osnova.search || osnova.hash) {
    throw new Error('CLUBMANAGER_MCP_API_URL mora kazati na lokalni HTTP API s potjo /api.');
  }

  let trenutna: Promise<Seja> | undefined;

  async function poslji(pot: string, metoda: 'GET' | 'POST' | 'PUT', telo?: object, seja?: Seja) {
    const headers = new Headers({ Accept: 'application/json', 'X-Requested-With': 'ClubManager' });
    if (telo) headers.set('Content-Type', 'application/json');
    if (seja) headers.set('Cookie', seja.piskotek);
    try {
      return await fetch(osnova.href + pot, {
        method: metoda, headers, body: telo && JSON.stringify(telo), redirect: 'error', signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new Error('Lokalni API ClubManager ni dosegljiv ali je zavrnil povezavo.');
    }
  }

  async function prijava(): Promise<Seja> {
    const odgovor = await poslji('/auth/prijava', 'POST', { ePosta: CLUBMANAGER_MCP_EMAIL, geslo: CLUBMANAGER_MCP_PASSWORD });
    if (!odgovor.ok) throw new Error(`Prijava namenskega računa ni uspela (HTTP ${odgovor.status}).`);
    const profil = prijavaShema.safeParse(await odgovor.json());
    const piskotek = odgovor.headers.getSetCookie().find((vrednost) => vrednost.startsWith('clubmanager.sid='))?.split(';', 1)[0];
    if (!profil.success || !piskotek) throw new Error('Potreben je veljaven namenski račun brez administratorske vloge.');
    return { id: profil.data.id, piskotek };
  }

  async function zahteva(pot: (seja: Seja) => string, metoda: 'GET' | 'PUT', telo?: object) {
    const pridobi = () => trenutna ??= prijava().catch((napaka: unknown) => {
      trenutna = undefined;
      throw napaka;
    });
    const uporabljena = pridobi();
    let seja = await uporabljena;
    let odgovor = await poslji(pot(seja), metoda, telo, seja);
    if (odgovor.status === 401) {
      if (trenutna === uporabljena) trenutna = undefined;
      seja = await pridobi();
      odgovor = await poslji(pot(seja), metoda, telo, seja);
    }
    if (!odgovor.ok) throw new Error(`ClubManager je zahtevo zavrnil (HTTP ${odgovor.status}).`);
    return odgovor.json() as Promise<unknown>;
  }

  return {
    preberi: (pot: string) => zahteva(() => pot, 'GET'),
    odgovori: (treningId: number, telo: object) => zahteva(({ id }) => `/treningi/${treningId}/udelezba/${id}`, 'PUT', telo),
  };
}
