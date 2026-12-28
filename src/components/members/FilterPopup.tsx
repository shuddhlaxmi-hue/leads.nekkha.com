import { RATIOS, SORTS } from '@/lib/views';
import { getDataset } from '@/lib/db';
import { Select, DateField, Hint } from '@/components/fields';
import { hrefFor, VIEWS, viewOn, viewPatch, curSym, type QueryParams } from './shared';

// Collapsible section — highlighted + auto-open with a badge when non-default selections exist.
function FSec({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <details className={`fsec ${count ? 'on' : ''}`} open={count > 0}>
      <summary>
        <span>{title}</span>
        {count > 0 && <em className="fbadge">{count} selected</em>}
        <i className="fchev">▾</i>
      </summary>
      <div className="fsec-body">{children}</div>
    </details>
  );
}

function F({ label, hint, example, children, span }: { label: string; hint: string; example?: string; children: React.ReactNode; span?: boolean }) {
  return (
    <div className={span ? 'span2' : undefined}>
      <label>{label} <Hint text={hint} example={example} /></label>
      {children}
    </div>
  );
}

export function FilterPopup({ p, countries }: { p: QueryParams; countries: { _id: string; c: number }[] }) {
  const keep = { tab: p.tab, q: p.q };
  const cur = curSym(getDataset(p.tab));
  const n = (keys: string[]) => keys.filter((k) => p[k]).length;
  const sortOptions = [
    { value: '', label: 'Network size (default)' },
    ...Object.entries(SORTS).filter(([id]) => id !== 'network').map(([id, s]) => ({ value: id, label: s.label })),
  ];
  return (
    <div className="overlay dark">
      <div className="fpop">
        <div className="fpop-head">
          <strong>Filters</strong>
          <a className="x" href={hrefFor(p, { f: undefined })}>✕</a>
        </div>
        <form method="GET" action="/">
          {Object.entries(keep).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}

          <FSec title="Segment" count={VIEWS.slice(1).some((t) => viewOn(t, p)) ? 1 : 0}>
            <div className="fpills">
              {VIEWS.map((t) => (
                <a key={t.id} className={`fpill ${viewOn(t, p) ? 'on' : ''}`}
                   href={hrefFor(p, viewPatch(t))}>
                  {t.label}
                </a>
              ))}
            </div>
          </FSec>

          <FSec title="Sort" count={(p.sort ? 1 : 0) + (p.dir === 'asc' ? 1 : 0) + (p.top === '1' ? 1 : 0)}>
            <div className="fgrid">
              <F label="Sort by" hint="Kis number/field pe list order karni hai." example="Network size = member ke neeche total kitne log hain — sabse bade network wale pehle.">
                <Select name="sort" defaultValue={p.sort} options={sortOptions} />
              </F>
              <F label="Direction" hint="High→Low = sabse bade pehle. Low→High = sabse chhote pehle." example="Invested + High→Low → sabse zyada invest karne wale member top pe.">
                <Select name="dir" defaultValue={p.dir === 'asc' ? 'asc' : 'desc'}
                  options={[{ value: 'desc', label: 'High → Low' }, { value: 'asc', label: 'Low → High' }]} />
              </F>
            </div>
            <div className="frow">
              <label className={`fpill ${p.top === '1' ? 'on' : ''}`}>
                <input type="checkbox" name="top" value="1" defaultChecked={p.top === '1'} /> Top 100 only
              </label>
              <Hint text="Sirf top 100 results dikhenge — baaki list hide ho jayegi." example="Top 100 referrers ya top 100 investors list chahiye to ise on karo." />
            </div>
          </FSec>

          <FSec title="Amount & network" count={n(['minInv', 'maxInv', 'minTurn', 'minNet', 'ratio', 'act', 'country'])}>
            <div className="fgrid">
              <F label={`Min investment ${cur}`} hint="Sirf woh members jinki own investment is amount ya zyada hai." example={`100 daalo → sirf ${cur}100+ invest karne wale dikhenge.`}>
                <input name="minInv" inputMode="decimal" defaultValue={p.minInv} placeholder="e.g. 100" />
              </F>
              <F label={`Max investment ${cur}`} hint="Own investment ki upper limit — isse zyada invest karne waale hide ho jayenge." example={`5000 daalo → ${cur}5,000 se zyada waale nahi dikhenge.`}>
                <input name="maxInv" inputMode="decimal" defaultValue={p.maxInv} placeholder="e.g. 5000" />
              </F>
              <F label={`Min turnover ${cur}`} hint="Member ka own turnover (uske poore subtree ka business) isse zyada ho." example={`500 → jinke network ka business ${cur}500+ hai.`}>
                <input name="minTurn" inputMode="decimal" defaultValue={p.minTurn} placeholder="e.g. 500" />
              </F>
              <F label="Min network size" hint="Member ke poore network (subtree) me kam se kam itne log hone chahiye." example="10 → jinke neeche 10 ya zyada log hain.">
                <input name="minNet" inputMode="numeric" defaultValue={p.minNet} placeholder="e.g. 10" />
              </F>
              <F label="Turnover vs investment" hint="Turnover ko own investment se compare karta hai — helpers aur recovered investors dhoondhne ke liye." example="≥ 80% → jinhone apni investment almost recover kar li (kamaya ≈ lagaya).">
                <Select name="ratio" defaultValue={p.ratio} options={RATIOS.map((r) => ({ value: r.id, label: r.label }))} />
              </F>
              <F label="Activated" hint="Sirf activated members, sirf non-activated, ya sab." example="Activated → jinki ID active ho chuki hai (investment confirm).">
                <Select name="act" defaultValue={p.act}
                  options={[{ value: '', label: 'All' }, { value: 'yes', label: 'Activated' }, { value: 'no', label: 'Not activated' }]} />
              </F>
              <F label="Country" hint="Member ka registered country — phone numbers isi country ke dial code se dikhte hain." example="Pakistan → sirf Pakistan ke members, +92 numbers." span>
                <Select name="country" defaultValue={p.country}
                  options={[{ value: '', label: 'All countries' }, ...countries.map((c) => ({ value: c._id, label: `${c._id} (${c.c})` }))]} />
              </F>
            </div>
          </FSec>

          <FSec title="Dates" count={n(['jfrom', 'jto', 'afrom', 'ato'])}>
            <div className="fgrid">
              <F label="Joined after" hint="Is date ya iske baad join karne waale members." example="01/10/2025 → October 2025 ke baad aaye log.">
                <DateField name="jfrom" defaultValue={p.jfrom} />
              </F>
              <F label="Joined before" hint="Is date ya isse pehle join karne waale members." example="31/12/2025 → 2025 tak ke saare joinees.">
                <DateField name="jto" defaultValue={p.jto} />
              </F>
              <F label="Activated after" hint="Is date ya iske baad activate hue members." example="01/11/2025 → November ke baad activate hue.">
                <DateField name="afrom" defaultValue={p.afrom} />
              </F>
              <F label="Activated before" hint="Is date ya isse pehle activate hue members." example="15/12/2025 → 15 Dec tak activate hue.">
                <DateField name="ato" defaultValue={p.ato} />
              </F>
            </div>
          </FSec>

          <FSec title="More filters" count={n(['minDir', 'maxNet', 'minDirInv', 'minIndInv', 'minAge', 'maxAge', 'parent', 'upline', 'email', 'em'])}>
            <div className="fgrid">
              <F label="Min directs" hint="Kam se kam itne direct referrals hone chahiye." example="5 → jinke 5+ direct referrals hain (active recruiters).">
                <input name="minDir" inputMode="numeric" defaultValue={p.minDir} placeholder="e.g. 5" />
              </F>
              <F label="Max network size" hint="Network size ki upper limit — chhote networks wale members dhoondhne ke liye." example="50 + Min investment 100 → chhota network par khud invest karne wale.">
                <input name="maxNet" inputMode="numeric" defaultValue={p.maxNet} placeholder="e.g. 50" />
              </F>
              <F label={`Min direct inv. ${cur}`} hint="Direct children ki total investment is amount ya zyada ho — direct helper leaders ke liye." example={`200 → jinki direct downline ne ${cur}200+ invest kiya.`}>
                <input name="minDirInv" inputMode="decimal" defaultValue={p.minDirInv} placeholder="e.g. 200" />
              </F>
              <F label={`Min indirect inv. ${cur}`} hint="Directs ko chhod ke baaki downline ki total investment — deep network builders ke liye." example={`1000 → jinki andar ki downline ne ${cur}1,000+ lagaya.`}>
                <input name="minIndInv" inputMode="decimal" defaultValue={p.minIndInv} placeholder="e.g. 1000" />
              </F>
              <F label="Min age" hint="nexamarket: member ka DOB'den hesaplanan tam yas — bu yas ya ustu." example="25 → 25 yas ve ustu uyeler (onboarding'de DOB verenler).">
                <input name="minAge" inputMode="numeric" defaultValue={p.minAge} placeholder="e.g. 25" />
              </F>
              <F label="Max age" hint="nexamarket: yas ustu sinir — genc uyeleri bulmak icin." example="35 + Min age 25 → 25-35 yas arasi uyeler.">
                <input name="maxAge" inputMode="numeric" defaultValue={p.maxAge} placeholder="e.g. 35" />
              </F>
              <F label="Direct upline ID" hint="Sirf is member ID ke direct children dikhenge." example="BHQ2PD → B. K. Jha ke 23 direct referrals ki list.">
                <input name="parent" defaultValue={p.parent} placeholder="e.g. BHQ2PD" />
              </F>
              <F label="In network of (any level)" hint="Is member ke poore subtree ke log dikhenge — wo kisi bhi level pe ho." example="70OJ9O → Ankit ka poora 20,157-member network.">
                <input name="upline" defaultValue={p.upline} placeholder="e.g. 70OJ9O" />
              </F>
              <F label="Email contains" hint="Email address me yeh text hona chahiye." example="gmail → sirf gmail IDs wale members.">
                <input name="email" defaultValue={p.email} placeholder="e.g. gmail" />
              </F>
              <F label="Email" hint="Sirf woh members jinki email saved hai — ya jinki nahi hai." example="No email → jinpe contact sirf phone se possible hai.">
                <Select name="em" defaultValue={p.em}
                  options={[{ value: '', label: 'Any' }, { value: 'yes', label: 'Has email' }, { value: 'no', label: 'No email' }]} />
              </F>
            </div>
          </FSec>

          <div className="fpop-actions">
            <a className="btn ghost" href={hrefFor(keep as QueryParams, {})}>Reset all</a>
            <button className="btn" type="submit">Apply</button>
          </div>
        </form>
      </div>
    </div>
  );
}
