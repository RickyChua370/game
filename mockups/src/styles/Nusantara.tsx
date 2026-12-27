import { ACTIONS, DISTRICT_STATS, EVENT, fmtMetric, LOCKED_METRICS, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PPK_HOTSPOTS, PROBLEMS, QUESTS, RAID, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, viewBox } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import './nusantara.css';

/** Songket-inspired diamond lattice and "pucuk rebung" (bamboo shoot) border, as reusable SVG patterns. */
export function NusantaraDefs({ id = 'nu' }: { id?: string }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <pattern id={`${id}-songket`} width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M14 2L26 14L14 26L2 14Z" fill="none" stroke="#c9a227" strokeWidth="0.8" />
          <path d="M14 9L19 14L14 19L9 14Z" fill="#c9a227" />
          <circle cx="0" cy="0" r="1.4" fill="#c9a227" /><circle cx="28" cy="0" r="1.4" fill="#c9a227" />
          <circle cx="0" cy="28" r="1.4" fill="#c9a227" /><circle cx="28" cy="28" r="1.4" fill="#c9a227" />
        </pattern>
        <pattern id={`${id}-rebung`} width="22" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 14L11 1L22 14Z" fill="#c9a227" />
          <path d="M5 14L11 6L17 14Z" fill="#0e4d5c" />
          <path d="M9 14L11 11L13 14Z" fill="#c9a227" />
        </pattern>
        <pattern id={`${id}-batik`} width="60" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 15q7.5-10 15 0t15 0 15 0 15 0" fill="none" stroke="#c9a227" strokeOpacity="0.18" strokeWidth="1" />
          <path d="M0 25q7.5-6 15 0t15 0 15 0 15 0" fill="none" stroke="#c9a227" strokeOpacity="0.1" strokeWidth="1" />
          <circle cx="15" cy="7" r="1.2" fill="#c9a227" fillOpacity="0.2" />
          <circle cx="45" cy="7" r="1.2" fill="#c9a227" fillOpacity="0.2" />
        </pattern>
      </defs>
    </svg>
  );
}

const Band = ({ id = 'nu', flip = false }: { id?: string; flip?: boolean }) => (
  <svg className="band" width="100%" height="14" style={flip ? { transform: 'scaleY(-1)' } : undefined} aria-hidden>
    <rect width="100%" height="14" fill={`url(#${id}-rebung)`} />
  </svg>
);

const supportFill = (v: number) => `color-mix(in srgb, #d64533 ${Math.round(((v - 30) / 40) * 70)}%, #f6f1e7)`;

export function Nusantara() {
  return (
    <div className="screen s-nu">
      <NusantaraDefs />
      <div className="nu-bg" />

      <header className="nu-top">
        <div className="nu-party">
          <svg width="52" height="52" viewBox="-26 -26 52 52" aria-hidden>
            <path d="M0-24L7-17H17V-7L24 0L17 7V17H7L0 24L-7 17H-17V7L-24 0L-17-7V-17H-7Z" fill="#c9a227" />
            <circle r="16" fill="#d64533" stroke="#f6f1e7" strokeWidth="2" />
            <text y="5" textAnchor="middle" className="nu-ph">{PLAYER.short}</text>
          </svg>
          <div>
            <b>{PLAYER.party}</b>
            <small>{PLAYER.role} Selangor · Ibu Pejabat Tahap {PLAYER.hq}</small>
          </div>
        </div>
        <div className="nu-res">
          {[
            { ic: 'coin', my: 'Perbendaharaan', en: 'Treasury', v: `RM ${RESOURCES.treasury.value}j`, sub: `/ ${RESOURCES.treasury.cap}j`, pct: RESOURCES.treasury.value / RESOURCES.treasury.cap },
            { ic: 'star', my: 'Modal Politik', en: 'Political Capital', v: `${RESOURCES.capital.value}`, sub: `/ ${RESOURCES.capital.cap}`, pct: RESOURCES.capital.value / RESOURCES.capital.cap },
            { ic: 'hardhat', my: 'Kontraktor', en: 'Contractors', v: `${RESOURCES.contractors.value}`, sub: `/ ${RESOURCES.contractors.cap} free`, pct: 0.5 },
          ].map((r) => (
            <div key={r.my} className="nu-r">
              <span className="nu-r-ic"><Glyph name={r.ic} size={16} stroke={2} /></span>
              <div>
                <small>{r.my} <em>{r.en}</em></small>
                <div><b>{r.v}</b> <span>{r.sub}</span></div>
                <i><b style={{ width: `${r.pct * 100}%` }} /></i>
              </div>
            </div>
          ))}
          <button className="nu-collect"><Glyph name="coin" size={15} /> Kutip +RM {RESOURCES.uncollected}j</button>
        </div>
        <div className="nu-date"><b>Tahun 1 · Disember</b><small>PRU dalam {PLAYER.ge}</small></div>
      </header>
      <Band />

      <main className="nu-main">
        <aside className="nu-col">
          <section className="nu-card">
            <h3>Petunjuk Utama <small>Key indicators</small></h3>
            {METRICS.map((m) => {
              const pct = ((m.value - m.min) / (m.max - m.min)) * 100;
              return (
                <div key={m.id} className={`nu-m ${metricOk(m)}`}>
                  <div><span>{m.malay}<small>{m.label}</small></span><b>{fmtMetric(m)}</b></div>
                  <i><b style={{ width: `${pct}%` }} /><em style={{ left: `${((m.danger - m.min) / (m.max - m.min)) * 100}%` }} /></i>
                </div>
              );
            })}
            <div className="nu-locked">{LOCKED_METRICS.map((l) => <span key={l.label}><Glyph name="lock" size={10} /> {l.label} · Tahap {l.level}</span>)}</div>
          </section>
          <section className="nu-card ppk">
            <h3>Ancaman {PPK.short} <b>{PPK.total}%</b></h3>
            <p>{PPK.name} sedang menyebar fitnah di Klang. <em>Spreading fake news in Klang.</em></p>
            <button>Serangan: {RAID.title} · {RAID.timer}</button>
          </section>
          <section className="nu-card">
            <h3>Misi <small>Missions</small></h3>
            {QUESTS.map((q) => (
              <div key={q.title} className="nu-q">
                <small>{q.type}</small>
                <div><b>{q.title}</b><em>{q.progress}/{q.goal}</em></div>
                <i><b style={{ width: `${(q.progress / q.goal) * 100}%` }} /></i>
              </div>
            ))}
          </section>
        </aside>

        <section className="nu-map">
          <div className="nu-overlays">
            {OVERLAYS.map((o) => <button key={o} className={o === 'Support' ? 'on' : ''}>{o}</button>)}
          </div>
          <div className="nu-crumb">Malaysia <span>›</span> <b>Selangor Darul Ehsan</b></div>
          <NuMap />
        </section>

        <aside className="nu-col right">
          <section className="nu-event">
            <div className="nu-ev-head">
              <Band id="nu" />
              <div className="nu-ev-title">
                <span><Glyph name="flood" size={16} stroke={2} /> Bencana · {EVENT.kind}</span>
                <h2>{EVENT.title}</h2>
              </div>
            </div>
            <p>{EVENT.body}</p>
            <div className="nu-choices">
              {EVENT.choices.map((c) => <button key={c.label}><span>{c.label}</span><em>{c.cost}</em></button>)}
            </div>
            <div className="nu-dyk"><b>Tahukah anda?</b> {EVENT.lesson}</div>
          </section>
        </aside>
      </main>

      <Band flip />
      <footer className="nu-dock">
        {ACTIONS.map((a) => (
          <button key={a.id} className={a.locked ? 'locked' : ''}>
            <span className="nu-dk-ic"><Glyph name={a.id} size={19} stroke={1.8} /></span>
            <span><b>{a.label}</b><small>{a.locked ? `Tahap ${a.locked}` : a.en}</small></span>
            {a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </footer>
      <span className="mock-tag" style={{ right: 12, bottom: 10, color: '#c9a227' }}>Mockup · illustrative data</span>
    </div>
  );
}

function NuMap() {
  return (
    <svg className="map" viewBox={viewBox()} preserveAspectRatio="xMidYMid meet">
      <defs><clipPath id="nu-clip"><path d={MAP.selangor} /></clipPath></defs>
      <rect x="-200" y="-200" width="1400" height="1400" fill="url(#nu-batik)" />
      {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => <text key={n} x={x} y={y} className="nb-label">{n}</text>)}
      <path d={MAP.selangor} className="land-shadow" transform="translate(6 8)" />
      <g clipPath="url(#nu-clip)">
        {MAP.districts.map((d) => <path key={d.id} d={d.d} fill={supportFill(DISTRICT_STATS[d.id].support)} />)}
        {MAP.contours.map((c) => <path key={c.elev} d={c.d} className="contour" />)}
        {MAP.districts.map((d) => <path key={d.id} d={d.d} className="district" />)}
      </g>
      <path d={MAP.selangor} className="outline" />
      {MAP.rivers.map((r) => <path key={r.ref} d={r.d} className="river" />)}
      {MAP.roads.map((r) => <path key={r.ref} d={r.d} className="road" />)}
      {MAP.rail.filter((r) => !isUrbanRail(r.kind)).map((r) => <path key={r.ref} d={r.d} className={isFuture(r.ref) ? 'rail future' : 'rail'} />)}
      {MAP.districts.map((d) => {
        const off: Record<string, [number, number]> = { petaling: [-30, -70], klang: [-80, -38], gombak: [10, -45], 'hulu-langat': [30, 40] };
        const [dx, dy] = off[d.id] ?? [0, 0];
        return (
          <g key={d.id} transform={`translate(${d.cx + dx} ${d.cy + dy})`} className="d-label">
            <text textAnchor="middle">{d.name}</text>
            <text y="17" textAnchor="middle" className="pct">{DISTRICT_STATS[d.id].support}% sokongan</text>
          </g>
        );
      })}
      {MAP.towns.filter((t) => t.tier === 1 || t.tier === 2).map((t) => (
        <g key={t.id} transform={`translate(${t.x} ${t.y})`} className="town"><path d="M0-4L4 0L0 4L-4 0Z" /></g>
      ))}
      {PPK_HOTSPOTS.map((h) => (
        <g key={h.id} transform={`translate(${h.at[0]} ${h.at[1]})`} className="ppk">
          <circle r={h.r * 0.75} />
          <text y={h.r * 0.75 + 16} textAnchor="middle">PPK {h.value}%</text>
        </g>
      ))}
      {SITES.map((s) => (
        <g key={s.id} transform={`translate(${s.at[0]} ${s.at[1]})`} className={`medal ${s.status}`}>
          <path d="M0-15L4.5-10.5H10.5V-4.5L15 0L10.5 4.5V10.5H4.5L0 15L-4.5 10.5H-10.5V4.5L-15 0L-10.5-4.5V-10.5H-4.5Z" />
          <circle r="10.5" />
          <GlyphG name={s.kind} size={13} stroke={2} />
        </g>
      ))}
      {PROBLEMS.map((p) => (
        <g key={p.id} transform={`translate(${p.at[0] + 16} ${p.at[1] - 16})`} className="prob">
          <circle r="8" /><text y="4" textAnchor="middle">!</text>
        </g>
      ))}
    </svg>
  );
}
