import { useId, type ReactNode } from 'react'
export function LabFrame({ title, intro, controls, readouts, verdict, note, children }: { title: string; intro: string; controls: ReactNode; readouts: ReactNode; verdict: string; note: string; children: ReactNode }) {
  return <div className="lab"><div className="lab-in">
    <header><h2>{title}</h2><p>{intro}</p></header>
    <div className="lab-fig">{children}</div>
    <div className="lab-ctl">{controls}</div>
    <dl className="lab-out">{readouts}</dl>
    <p className="lab-verdict" role="status">{verdict}</p>
    <p className="small">{note}</p>
  </div></div>
}
export function Slider({ label, min, max, step, value, onChange, show }: { label: string; min: number; max: number; step: number; value: number; onChange: (n: number) => void; show: string }) {
  const id = useId()
  return <div className="slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output><input id={id} type="range" {...{ min, max, step, value }} aria-valuetext={show} onChange={e => onChange(+e.target.value)} /></div>
}
export function Choice({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (s: string) => void }) {
  const id = useId()
  return <div className="slider"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => onChange(e.target.value)}>{options.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
}
export function Readout({ label, value, unit, alert }: { label: string; value: string; unit?: string; alert?: boolean }) {
  return <div data-alert={alert || undefined}><dt>{label}</dt><dd>{value}{unit && <small> {unit}</small>}</dd></div>
}
