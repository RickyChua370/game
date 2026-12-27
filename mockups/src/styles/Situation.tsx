import { ACTIONS, DISTRICT_STATS, EVENT, FEED, fmtMetric, LOCKED_METRICS, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PPK_HOTSPOTS, PROBLEMS, QUESTS, RAID, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, town, viewBox } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import './situation.css';

function Spark({ values, w = 120, h = 28 }: { values: number[]; w?: number; h?: number }) {
  const lo = Math.min(...values), hi = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - lo) / (hi - lo || 1)) * (h - 4) - 2}`);
  return (
    <svg width={w} height={h} className="spark">
      <polyline points={pts.join(' ')} fill="none" strokeWidth={1.5} />
      <circle cx={w} cy={pts.at(-1)!.split(',')[1]} r={2.5} />
    </svg>
  );
}

export function Situation() {
  return (
    <div className="screen s-sit">
      <header className="sit-top">
        <div className="sit-brand">
          <span className="sit-logo">{PLAYER.short}</span>
          <div>
            <div className="sit-crumb">MALAYSIA <span>/</span> <b>SELANGOR</b> <span>/</span> ALL DISTRICTS</div>
            <div className="sit-sub">{PLAYER.party} · {PLAYER.role} · HQ LV {PLAYER.hq}</div>
          </div>
        </div>
        <div className="sit-res">
          <Res label="TREASURY" value={`RM ${RESOURCES.treasury.value}m`} sub={`/ ${RESOURCES.treasury.cap}m`} pct={RESOURCES.treasury.value / RESOURCES.treasury.cap} />
          <Res label="POL. CAPITAL" value={`${RESOURCES.capital.value}`} sub={`/ ${RESOURCES.capital.cap}`} pct={RESOURCES.capital.value / RESOURCES.capital.cap} />
          <Res label="CONTRACTORS" value={`${RESOURCES.contractors.value}`} sub={`/ ${RESOURCES.contractors.cap} free`} pct={0.5} />
          <button className="sit-collect"><Glyph name="coin" size={16} /> COLLECT +RM {RESOURCES.uncollected}m</button>
        </div>
        <div className="sit-clock">
          <div>Y1 · DEC · WK 2</div>
          <small>GE T-MINUS <b>{PLAYER.ge}</b></small>
        </div>
      </header>

      <main className="sit-main">
        <aside className="sit-col">
          <section className="sit-panel">
            <h3>KEY INDICATORS</h3>
            <div className="kpis">
              {METRICS.map((m) => (
                <div key={m.id} className={`kpi ${metricOk(m)}`}>
                  <div className="kpi-label">{m.label.toUpperCase()}</div>
                  <div className="kpi-val">{fmtMetric(m)}</div>
                  <Spark values={m.trend} />
                  <div className="kpi-th">DANGER {m.higherIsBetter ? '<' : '>'} {m.danger}{m.unit}</div>
                </div>
              ))}
            </div>
            <div className="locked-row">
              {LOCKED_METRICS.map((l) => <span key={l.label}><Glyph name="lock" size={11} /> {l.label} · LV {l.level}</span>)}
            </div>
          </section>

          <section className="sit-panel threat">
            <h3><Glyph name="megaphone" size={14} /> THREAT: {PPK.short} <span className="threat-val">{PPK.total}%</span></h3>
            <small>{PPK.name}. Riots possible above 50%.</small>
            <ul className="threat-list">
              {Object.entries(DISTRICT_STATS).sort((a, b) => b[1].ppk - a[1].ppk).slice(0, 5).map(([id, s]) => (
                <li key={id}>
                  <span>{MAP.districts.find((d) => d.id === id)!.name}</span>
                  <i><b style={{ width: `${s.ppk * 2}%` }} /></i>
                  <em>{s.ppk}%</em>
                </li>
              ))}
            </ul>
            <button className="raid">
              <span>RAID · {RAID.title.toUpperCase()}</span>
              <b>RESPOND {RAID.timer}</b>
            </button>
          </section>

          <section className="sit-panel">
            <h3>OBJECTIVES</h3>
            {QUESTS.map((q) => (
              <div key={q.title} className="obj">
                <div className="obj-head"><span>{q.type.toUpperCase()}</span><em>{q.progress}/{q.goal}</em></div>
                <div className="obj-title">{q.title}</div>
                <i><b style={{ width: `${(q.progress / q.goal) * 100}%` }} /></i>
              </div>
            ))}
          </section>
        </aside>

        <section className="sit-map">
          <div className="overlays">
            <Glyph name="layers" size={14} />
            {OVERLAYS.map((o) => <button key={o} className={o === 'PPK influence' ? 'on' : ''}>{o.toUpperCase()}</button>)}
          </div>
          <SitMap />
          <div className="sit-legend">
            <span><i className="lg-site" /> STATE ASSET</span>
            <span><i className="lg-fed" /> FEDERAL ASSET</span>
            <span><i className="lg-prob" /> ISSUE</span>
            <span><i className="lg-ppk" /> PPK INFLUENCE</span>
            <span><i className="lg-future" /> ECRL (UNDER CONSTRUCTION)</span>
          </div>
          <div className="sit-coords">3.0733° N  101.5185° E · ZOOM: STATE</div>
        </section>

        <aside className="sit-col right">
          <section className="sit-panel incident">
            <div className="inc-head">
              <span className="inc-tag">INCIDENT #0042 · {EVENT.kind.toUpperCase()}</span>
              <span className="inc-live"><i /> LIVE</span>
            </div>
            <h2>{EVENT.title}</h2>
            <p>{EVENT.body}</p>
            <div className="inc-stats">
              <div><b>1,200</b><small>EVACUATED</small></div>
              <div><b>6</b><small>PPS OPEN</small></div>
              <div><b>34mm/h</b><small>RAINFALL</small></div>
            </div>
            <div className="inc-choices">
              {EVENT.choices.map((c, i) => (
                <button key={c.label}><kbd>{i + 1}</kbd><span>{c.label}</span><em>{c.cost}</em></button>
              ))}
            </div>
            <div className="inc-lesson"><b>BRIEFING</b> {EVENT.lesson}</div>
          </section>

          <section className="sit-panel feed">
            <h3>LIVE FEED</h3>
            <ul>
              {FEED.map((f, i) => (
                <li key={i} className={`t-${f.tone}`}><time>{f.time}</time><span>{f.text}</span></li>
              ))}
            </ul>
          </section>
        </aside>
      </main>

      <footer className="sit-dock">
        {ACTIONS.map((a, i) => (
          <button key={a.id} className={a.locked ? 'locked' : ''}>
            <Glyph name={a.id} size={16} />
            <span>{a.label.toUpperCase()}</span>
            <kbd>{a.locked ? <>LV {a.locked}</> : 'BPHGKI'[i]}</kbd>
            {a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </footer>
      <span className="mock-tag" style={{ right: 10, bottom: 14, color: '#5c6f8f' }}>Mockup · illustrative data</span>
    </div>
  );
}

function Res({ label, value, sub, pct }: { label: string; value: string; sub: string; pct: number }) {
  return (
    <div className="res">
      <small>{label}</small>
      <div><b>{value}</b> <span>{sub}</span></div>
      <i><b style={{ width: `${pct * 100}%` }} /></i>
    </div>
  );
}

function SitMap() {
  const ppkMax = 40;
  return (
    <svg className="map" viewBox={viewBox()} preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="sit-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#16243d" strokeWidth="1" />
        </pattern>
        <radialGradient id="sit-hot">
          <stop offset="0" stopColor="#E5484D" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#E5484D" stopOpacity="0.15" />
          <stop offset="1" stopColor="#E5484D" stopOpacity="0" />
        </radialGradient>
        <filter id="sit-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="sit-clip"><path d={MAP.selangor} /></clipPath>
      </defs>
      <rect x="-200" y="-200" width="1400" height="1400" fill="url(#sit-grid)" />
      {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => <text key={n} x={x} y={y} className="nb-label">{n.toUpperCase()}</text>)}
      <path d={MAP.selangor} className="land" />
      <g clipPath="url(#sit-clip)">
        {MAP.districts.map((d) => (
          <path key={d.id} d={d.d} fill="#E5484D" fillOpacity={(DISTRICT_STATS[d.id].ppk / ppkMax) * 0.22} stroke="none" />
        ))}
        {MAP.contours.map((c) => <path key={c.elev} d={c.d} className="contour" />)}
        {PPK_HOTSPOTS.map((h) => <circle key={h.id} cx={h.at[0]} cy={h.at[1]} r={h.r * 1.4} fill="url(#sit-hot)" />)}
        {MAP.districts.map((d) => <path key={d.id} d={d.d} className="district" />)}
      </g>
      {MAP.rivers.map((r) => <path key={r.ref} d={r.d} className="river" />)}
      {MAP.roads.map((r) => <path key={r.ref} d={r.d} className="road" />)}
      {MAP.rail.map((r) => <path key={r.ref} d={r.d} className={isFuture(r.ref) ? 'rail future' : isUrbanRail(r.kind) ? 'rail urban' : 'rail'} />)}
      <path d={MAP.selangor} className="outline" filter="url(#sit-glow)" />

      {MAP.districts.map((d) => {
        const s = DISTRICT_STATS[d.id];
        const dx = d.id === 'petaling' ? -40 : d.id === 'klang' ? -60 : 0;
        const dy = d.id === 'petaling' ? -55 : d.id === 'klang' ? -30 : d.id === 'gombak' ? -30 : 0;
        return (
          <g key={d.id} transform={`translate(${d.cx + dx} ${d.cy + dy})`} className="d-label">
            <text textAnchor="middle">{d.name.toUpperCase()}</text>
            <text y="14" textAnchor="middle" className={s.ppk >= 30 ? 'hot' : ''}>PPK {s.ppk}%</text>
          </g>
        );
      })}

      {MAP.towns.filter((t) => t.tier <= 2 && t.tier > 0).map((t) => (
        <g key={t.id} transform={`translate(${t.x} ${t.y})`} className="town">
          <rect x="-2.5" y="-2.5" width="5" height="5" />
          <text x="7" y="4">{t.name}</text>
        </g>
      ))}
      {['kuala-lumpur', 'putrajaya'].map((id) => {
        const t = town(id);
        return <text key={id} x={t.x + (id === 'putrajaya' ? 34 : 0)} y={t.y + (id === 'putrajaya' ? 22 : 4)} textAnchor="middle" className="ft">{id === 'kuala-lumpur' ? 'KL' : 'PUTRAJAYA'}</text>;
      })}

      {PPK_HOTSPOTS.map((h) => (
        <g key={h.id} transform={`translate(${h.at[0]} ${h.at[1]})`}>
          <circle r="16" className="pulse" />
          <circle r="4" fill="#E5484D" />
        </g>
      ))}

      {SITES.map((s) => (
        <g key={s.id} transform={`translate(${s.at[0]} ${s.at[1]})`} className={`site ${s.status}`}>
          <rect x="-11" y="-11" width="22" height="22" rx="3" />
          <GlyphG name={s.kind} size={15} stroke={2} />
          {s.status === 'building' && (
            <>
              <circle r="17" className="ring-bg" />
              <circle r="17" className="ring" strokeDasharray={`${2 * Math.PI * 17 * 0.17} 999`} transform="rotate(-90)" />
              <text x="22" y="-6" className="site-label">POND · 3H19M</text>
            </>
          )}
        </g>
      ))}

      {PROBLEMS.map((p) => (
        <g key={p.id} transform={`translate(${p.at[0]} ${p.at[1]})`} className={`prob ${p.kind}`}>
          <path d="M0-11L10 7H-10Z" />
          <text y="4" textAnchor="middle">!</text>
        </g>
      ))}

      {/* Event crosshair */}
      <g transform={`translate(${PROBLEMS[0].at[0]} ${PROBLEMS[0].at[1]})`} className="xhair">
        <circle r="30" />
        <path d="M-42 0h-16M42 0h16M0-42v-16M0 42v16" />
        <text x="36" y="-34">#0042 FLASH FLOOD</text>
      </g>
    </svg>
  );
}
