import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUporabnik } from '../auth';
import { ZgodovinaRazpolozljivosti } from '../components/razpolozljivost';
import { GlavaStrani, Kartica, Obvestilo, Polje, Stanje, useNalozi, useOddaja, Znacka } from '../components/ui';
import { datum } from '../format';
import { polnoIme, VLOGE, type Profil } from '../tipi';

/** Profil uporabnika z vsemi članstvi. Brez parametra prikaže profil prijavljenega uporabnika. */
export function ProfilStran() {
  const jaz = useUporabnik();
  const id = Number(useParams().id ?? jaz.id);
  return <NalozenProfil key={id} id={id} mojProfil={id === jaz.id} />;
}

function NalozenProfil({ id, mojProfil }: { id: number; mojProfil: boolean }) {
  const { nastavi } = useAuth();
  const { podatki: profil, napaka, nalaganje } = useNalozi(() => api.get<Profil>(`/uporabniki/${id}`), [id]);
  const [shranjeniProfil, setShranjeniProfil] = useState<Profil | null>(null);
  const prikaz = shranjeniProfil ?? profil;
  if (!prikaz) return <Stanje nalaganje={nalaganje} napaka={napaka} />;

  return (
    <>
      <GlavaStrani
        naslov={polnoIme(prikaz)}
        podnaslov={
          <>
            {prikaz.ePosta}
            {prikaz.jeAdministrator && ' · administrator kluba'}
          </>
        }
      />
      {mojProfil && <ImeProfila profil={prikaz} obShranitvi={(posodobljen) => {
        setShranjeniProfil(posodobljen);
        nastavi(posodobljen);
      }} />}
      <Kartica naslov="Članstva v ekipah">
        {prikaz.clanstva.length === 0 ? (
          <p className="tiho">Uporabnik ni član nobene ekipe.</p>
        ) : (
          <div className="tabela-ovoj">
            <table>
              <thead>
                <tr>
                  <th>Ekipa</th>
                  <th>Sezona</th>
                  <th>Vloge</th>
                  <th>Pridružitev</th>
                  <th>Odhod</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {prikaz.clanstva.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/ekipe/${c.ekipa.id}`}>{c.ekipa.naziv}</Link>
                    </td>
                    <td>{c.sezona.naziv}</td>
                    <td>{c.vloge.map((v) => VLOGE[v]).join(', ')}</td>
                    <td>{datum(c.datumPridruzitve)}</td>
                    <td>{datum(c.datumOdhoda)}</td>
                    <td>{c.jeAktivno ? <Znacka barva="zelena">Aktivno</Znacka> : <Znacka>Preteklo</Znacka>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kartica>
      {/* Zgodovino razpoložljivosti igralec vidi na svojem profilu (US-16, AC 2). */}
      {mojProfil && prikaz.clanstva.some((c) => c.vloge.includes('IGRALEC')) && <ZgodovinaRazpolozljivosti />}
    </>
  );
}

function ImeProfila({ profil, obShranitvi }: { profil: Profil; obShranitvi: (profil: Profil) => void }) {
  const [obrazec, setObrazec] = useState<{ ime: string; priimek: string } | null>(null);
  const [shranjeno, setShranjeno] = useState(false);
  const oddaja = useOddaja();

  async function shrani(e: FormEvent) {
    e.preventDefault();
    if (!obrazec) return;
    const ok = await oddaja.oddaj(async () => obShranitvi(await api.patch<Profil>('/uporabniki/jaz', obrazec)));
    if (ok) {
      setObrazec(null);
      setShranjeno(true);
    }
  }

  return (
    <Kartica naslov="Osebni podatki" dejanja={!obrazec && (
      <button className="gumb" type="button" onClick={() => {
        setShranjeno(false);
        setObrazec({ ime: profil.ime, priimek: profil.priimek });
      }}>Uredi ime</button>
    )}>
      {shranjeno && <Obvestilo vrsta="uspeh">Ime in priimek sta shranjena.</Obvestilo>}
      {obrazec && (
        <form className="obrazec" onSubmit={shrani} noValidate>
          {oddaja.napaka && <Obvestilo vrsta="napaka">{oddaja.napaka}</Obvestilo>}
          <Polje oznaka="Ime" napaka={oddaja.polja.ime}>
            <input autoComplete="given-name" value={obrazec.ime} disabled={oddaja.posiljanje}
              onChange={(e) => setObrazec({ ...obrazec, ime: e.target.value })} />
          </Polje>
          <Polje oznaka="Priimek" napaka={oddaja.polja.priimek}>
            <input autoComplete="family-name" value={obrazec.priimek} disabled={oddaja.posiljanje}
              onChange={(e) => setObrazec({ ...obrazec, priimek: e.target.value })} />
          </Polje>
          <div className="dejanja">
            <button className="gumb gumb-glavni" type="submit" disabled={oddaja.posiljanje}>Shrani ime</button>
            <button className="gumb" type="button" disabled={oddaja.posiljanje} onClick={() => {
              oddaja.pocisti();
              setObrazec(null);
            }}>Prekliči</button>
          </div>
        </form>
      )}
    </Kartica>
  );
}
