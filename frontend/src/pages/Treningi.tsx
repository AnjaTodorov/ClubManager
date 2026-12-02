import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useUporabnik } from '../auth';
import { KarticaTreninga, ObrazecTreninga, terminTreninga, ZnackaTreninga } from '../components/treningi';
import { GlavaStrani, izNapake, Kartica, Obvestilo, Stanje, useNalozi } from '../components/ui';
import type { Trening } from '../tipi';

function TreningiBrezOdgovora({ uporabnikId }: { uporabnikId: number }) {
  const [treningi, setTreningi] = useState<Trening[]>([]);
  const [nalaganje, setNalaganje] = useState(true);
  const [napaka, setNapaka] = useState<string | null>(null);
  const [konflikt, setKonflikt] = useState<string | null>(null);
  const [zahteva, setZahteva] = useState(0);
  const zadnjaZahteva = useRef(0);

  useEffect(() => {
    let aktivna = true;
    const jeAktualna = () => aktivna && zahteva === zadnjaZahteva.current;
    void api.get<Trening[]>('/treningi?obdobje=prihajajoci&brezMojegaOdgovora=true').then(
      (podatki) => {
        if (!jeAktualna()) return;
        setTreningi(podatki);
        setNalaganje(false);
      },
      (e: unknown) => {
        if (!jeAktualna()) return;
        setNapaka(izNapake(e).sporocilo);
        setNalaganje(false);
      },
    );
    return () => { aktivna = false; };
  }, [zahteva]);

  function osvezi() {
    zadnjaZahteva.current += 1;
    setZahteva(zadnjaZahteva.current);
    setNapaka(null);
    setNalaganje(true);
  }

  return (
    <>
      {konflikt && <Obvestilo vrsta="napaka">{konflikt}</Obvestilo>}
      <Stanje nalaganje={nalaganje} napaka={napaka} />
      {napaka && <button className="gumb" onClick={osvezi}>Poskusi znova</button>}
      {!napaka && !nalaganje && treningi.length === 0 && (
        <p className="tiho">Ni prihajajočih treningov brez vašega odgovora.</p>
      )}
      {!napaka && treningi.length > 0 && (
        <ul className="seznam">
          {treningi.map((t) => (
            <KarticaTreninga
              key={t.id}
              trening={t}
              uporabnikId={uporabnikId}
              odgovorBrezEvidence
              obSpremembi={() => {
                setKonflikt(null);
                setTreningi((prejsnji) => prejsnji.filter((trening) => trening.id !== t.id));
                osvezi();
              }}
              obKonfliktu={(sporocilo) => {
                setKonflikt(sporocilo);
                osvezi();
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export function Treningi() {
  const uporabnik = useUporabnik();
  const [obdobje, setObdobje] = useState<'prihajajoci' | 'pretekli'>('prihajajoci');
  const [brezOdgovora, setBrezOdgovora] = useState(false);
  const treningi = useNalozi(() => api.get<Trening[]>(`/treningi?obdobje=${obdobje}`), [obdobje, brezOdgovora]);
  const [obrazecOdprt, setObrazecOdprt] = useState(false);
  const [uspeh, setUspeh] = useState<string | null>(null);

  // V izbirnem seznamu so samo aktivne ekipe, v katerih je uporabnik trener (US-05, AC 5).
  const trenerskeEkipe = uporabnik.ekipe.filter((e) => e.vloge.includes('TRENER') && !e.jeArhivirana);
  const kaziPovzetek = treningi.podatki?.some((t) => t.povzetek) ?? false;

  return (
    <>
      <GlavaStrani
        naslov="Treningi"
        dejanja={
          trenerskeEkipe.length > 0 &&
          !obrazecOdprt && (
            <button className="gumb gumb-glavni" onClick={() => { setObrazecOdprt(true); setUspeh(null); }}>
              Nov trening
            </button>
          )
        }
      />
      {uspeh && <Obvestilo vrsta="uspeh">{uspeh}</Obvestilo>}
      {obrazecOdprt && (
        <Kartica naslov="Nov trening">
          <ObrazecTreninga
            ekipe={trenerskeEkipe}
            obPreklicu={() => setObrazecOdprt(false)}
            obUspehu={async (t) => {
              setObrazecOdprt(false);
              setObdobje('prihajajoci');
              setBrezOdgovora(false);
              setUspeh(`Trening ekipe ${t.ekipa.naziv} je ustvarjen in viden v razporedu igralcev.`);
              await treningi.osvezi();
            }}
          />
        </Kartica>
      )}
      <Kartica
        dejanja={
          <div className="dejanja" role="group" aria-label="Obdobje">
            <button className={`gumb gumb-majhen${obdobje === 'prihajajoci' ? ' gumb-glavni' : ''}`} onClick={() => setObdobje('prihajajoci')}>
              Prihajajoči
            </button>
            <button className={`gumb gumb-majhen${obdobje === 'pretekli' ? ' gumb-glavni' : ''}`} onClick={() => {
              setObdobje('pretekli');
              setBrezOdgovora(false);
            }}>
              Pretekli
            </button>
            {obdobje === 'prihajajoci' && (
              <button
                className={`gumb gumb-majhen${brezOdgovora ? ' gumb-glavni' : ''}`}
                aria-pressed={brezOdgovora}
                onClick={() => setBrezOdgovora((vklopljen) => !vklopljen)}
              >
                Brez mojega odgovora
              </button>
            )}
          </div>
        }
      >
        {brezOdgovora && <TreningiBrezOdgovora uporabnikId={uporabnik.id} />}
        {!brezOdgovora && <Stanje nalaganje={treningi.nalaganje} napaka={treningi.napaka} />}
        {!brezOdgovora && treningi.podatki && treningi.podatki.length === 0 && (
          <p className="tiho">{obdobje === 'prihajajoci' ? 'Ni prihajajočih treningov.' : 'Ni preteklih treningov.'}</p>
        )}
        {!brezOdgovora && treningi.podatki && treningi.podatki.length > 0 && (
          <div className="tabela-ovoj">
            <table>
              <thead>
                <tr>
                  <th>Termin</th>
                  <th>Ekipa</th>
                  <th>Lokacija</th>
                  <th>Status</th>
                  {kaziPovzetek && <th>Prijave</th>}
                </tr>
              </thead>
              <tbody>
                {treningi.podatki.map((t) => (
                  <tr key={t.id}>
                    <td className={t.status === 'ODPOVEDAN' ? 'precrtano' : undefined}>
                      <Link to={`/treningi/${t.id}`}>
                        <strong>{terminTreninga(t)}</strong>
                      </Link>
                      {t.vsebina && <div className="tiho majhno">{t.vsebina}</div>}
                    </td>
                    <td>{t.ekipa.naziv}</td>
                    <td>{t.lokacija}</td>
                    <td>
                      <ZnackaTreninga trening={t} />
                    </td>
                    {kaziPovzetek && (
                      <td className="majhno">
                        {t.povzetek && t.status !== 'ODPOVEDAN'
                          ? `${t.povzetek.pride} pride · ${t.povzetek.nePride} ne pride · ${t.povzetek.niOdgovora} brez odgovora`
                          : '–'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kartica>
    </>
  );
}
