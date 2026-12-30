import { lazy, Suspense, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { HydrationTank, StreakPet } from './TrackerArt'
import { WellnessOverview, ScaleCard } from './WellnessHub'
import Intro from './Intro'
import { CreatorPage } from './JackedSections'
import type { ToolPage } from './ExtraFeatures'
import {getCloudConfig} from './pods-data'
import './intro.css'

const ExtraFeatures=lazy(()=>import('./ExtraFeatures'))

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  scale: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M7 10a5 5 0 0 1 10 0 M12 10l2-2',
  food: 'M4 3v5a3 3 0 0 0 6 0V3 M7 3v18 M20 3c-3 0-5 3-5 7v3h5 M20 3v18',
  gym: 'M6 5v14 M3 8v8 M18 5v14 M21 8v8 M6 12h12 M1 12h2 M21 12h2',
  water: 'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z M8 15a4 4 0 0 0 4 4',
  fire: 'M12 22a7 7 0 0 0 7-7c0-4-3-6-4-7 0 3-2 4-2 4 1-5-3-9-3-9 0 4-5 7-5 12a7 7 0 0 0 7 7Z M10 21c-2-3 1-5 2-7 0 2 3 3 2 6',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z M7 3v4 M17 3v4 M3 10h18',
  plus: 'M12 5v14 M5 12h14',
  right: 'M5 12h14 M13 6l6 6-6 6',
  diagonal: 'M7 17 17 7 M7 7h10v10',
  down: 'M4 7l6 6 4-4 6 6 M14 15h6V9',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12 M18 6 6 18',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 6v6l4 2',
  chart: 'M3 3v18h18 M8 17V9 M12 17V6 M16 17v-4 M20 17V4',
  camera: 'M4 7h3l2-3h6l2 3h3v13H4z M12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z M12 6v12 M6 12h12',
  wallet: 'M3 5h16v15H3z M3 8h18v9h-8a4 4 0 0 1 0-9h8 M17 12h1',
  sparkles: 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z',
  settings: 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
}
type IconName = keyof typeof paths
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

const trackers = [
  { id: 'weight', label: 'Weight', icon: 'scale', color: 'bg-[#25203a] text-[#c3aaff]', unit: 'kg', action: 'Log weight' },
  { id: 'diet', label: 'Nutrition', icon: 'food', color: 'bg-[#35271d] text-[#ffc583]', unit: 'kcal', action: 'Log meal' },
  { id: 'gym', label: 'Gym', icon: 'gym', color: 'bg-[#331d29] text-accent-text', unit: 'days', action: 'Gym check-in' },
  { id: 'water', label: 'Hydration', icon: 'water', color: 'bg-water-deep/60 text-water-blue', unit: 'L', action: 'Log water' },
] as const
type Kind = typeof trackers[number]['id']
type Page = 'overview' | 'wellness' | 'creator' | Kind | ToolPage
type Entry = { id: string; kind: Kind; date: string; value: number; name?: string }
const goals = { diet: 3500, water: 3000 }
const dateLabel = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', options).format(date)
function offset(days = 0) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}
function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function seed(): Entry[] {
  return []
}

const storageKey = 'grind-mode-tracker-local-v3'
function loadEntries(): Entry[] {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null) return JSON.parse(saved) as Entry[]
    const previous = localStorage.getItem('stride-tracker-session-v1')
    if (previous !== null) {
      // Reset gym history once; drop only demo meals so they don't count toward the real target.
      return (JSON.parse(previous) as Entry[]).filter(entry =>
        entry.kind !== 'gym' && !(entry.kind === 'diet' && ['meal1', 'meal2', 'meal3'].includes(entry.id)),
      )
    }
  } catch { /* browser storage unavailable or unreadable */ }
  return seed()
}
const panel = 'rounded-[20px] border border-card-line bg-card'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-brand-highlight/40 bg-linear-to-br from-brand-dark to-button-end px-4 font-bold text-on-accent transition-colors hover:from-[#df2446] hover:to-brand-dark'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-4 font-semibold hover:bg-tertiary'
const muted = 'text-secondary'
const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })
const liters = (value: number) => (value / 1000).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
const entryValue = (entry: Entry) => entry.kind === 'gym' ? 'Checked in' : entry.kind === 'water' ? `${number(entry.value)} ml` : `${number(entry.value)} ${entry.kind === 'weight' ? 'kg' : 'kcal'}`

function WeightChart({ entries }: { entries: Entry[] }) {
  const [range, setRange] = useState<'week' | 'month'>('week')
  const span = range === 'week' ? 7 : 28
  const days = Array.from({ length: span + 1 }, (_, i) => dayKey(offset(i - span)))
  const byDay = new Map(entries.filter(e => e.kind === 'weight').map(e => [e.date, e.value]))
  const data = days.flatMap((date, i) => byDay.has(date) ? [{ i, value: byDay.get(date)! }] : [])
  const min = data.length ? Math.floor(Math.min(...data.map(e => e.value)) - .05) : 70
  const max = data.length ? Math.max(min + 1, Math.ceil(Math.max(...data.map(e => e.value)) + .05)) : 74
  const coords = data.map(({ i, value }) => [i / span * 600, 12 + (max - value) / (max - min) * 128])
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')
  const change = data.length > 1 ? Math.round((data.at(-1)!.value - data[0].value) * 100) / 100 : null
  return <section className={`${panel} p-5 sm:p-6`}>
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-[19px] font-bold tracking-[-.025em]">Weight trend</h2><p className={`mt-1 text-sm ${muted}`}>Your progress over time</p></div>
      <div className="flex rounded-[10px] bg-elevated p-1" aria-label="Weight trend period">{(['week', 'month'] as const).map(r => <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${range === r ? 'bg-surface text-ink shadow-sm' : muted}`}>{r === 'week' ? 'Week' : 'Month'}</button>)}</div>
    </div>
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span className="text-[30px] leading-none font-extrabold tracking-[-.055em]">{data.length ? number(data.at(-1)!.value) : '—'} <span className={`text-sm font-semibold tracking-normal ${muted}`}>kg</span></span>
      {change !== null && <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-[#a7e9c1]">{change > 0 ? '+' : change < 0 ? '−' : ''}{number(Math.abs(change))} kg</span>}
    </div>
    {data.length ? <div role="img" aria-label={`Weight trend across ${data.length} entries, from ${number(data[0].value)} to ${number(data.at(-1)!.value)} kilograms`}>
      <div className="flex gap-3 sm:gap-4">
        <div aria-hidden="true" className={`flex h-[154px] shrink-0 flex-col justify-between py-1 text-xs tabular-nums ${muted}`}>{Array.from({ length: 5 }, (_, i) => <span key={i}>{number(max - (max - min) * i / 4)} kg</span>)}</div>
        <svg viewBox="-5 0 610 154" preserveAspectRatio="none" className="h-[154px] min-w-0 flex-1 overflow-visible" aria-hidden="true">
          <defs><linearGradient id="weight-fill" x2="0%" y2="100%"><stop stopColor="var(--color-brand)" stopOpacity=".24" /><stop offset="1" stopColor="var(--color-brand)" stopOpacity=".02" /></linearGradient></defs>
          {[12, 44, 76, 108, 140].map(y => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="var(--color-line)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />)}
          {coords.length > 1 && <><path d={`${line}L${coords.at(-1)![0]},140L${coords[0][0]},140Z`} fill="url(#weight-fill)" /><path d={line} fill="none" stroke="var(--color-brand-light)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></>}
          {coords.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === coords.length - 1 ? 4.6 : 3.2} fill={i === coords.length - 1 ? 'var(--color-brand-light)' : 'var(--color-card)'} stroke="var(--color-brand-light)" strokeWidth="1.6" vectorEffect="non-scaling-stroke"><title>{number(data[i].value)} kg</title></circle>)}
        </svg>
      </div>
      <div aria-hidden="true" className={`ml-11 flex justify-between gap-1 text-xs ${muted}`}>{[0, 1, 2, 3, 4].map(i => <span key={i}>{dateLabel(offset(Math.round((i - 4) * span / 4)), { month: 'short', day: 'numeric' })}</span>)}</div>
    </div> : <p className={`py-10 text-center text-sm ${muted}`}>Log your weight to start seeing a trend.</p>}
  </section>
}

function GymWeek({ gymDays, streak, checkIn }: { gymDays: Set<string>; streak: number; checkIn: () => void }) {
  const today = dayKey()
  const doneToday = gymDays.has(today)
  const mood = doneToday ? 'celebrating' : streak ? 'hopeful' : 'comforting'
  const petMessage = { celebrating: 'Ember is doing a happy dance!', hopeful: 'Ember is ready to keep your streak going.', comforting: 'Ember is here for a fresh start.' }[mood]
  return <section className={`${panel} flex min-w-0 flex-col overflow-hidden`}>
    <div className="relative isolate flex min-h-[275px] flex-1 items-center overflow-hidden border-b border-strong bg-[radial-gradient(ellipse_at_83%_22%,#5d315f_0%,transparent_53%),linear-gradient(119deg,var(--color-streak-start),var(--color-streak-end)_74%)] px-5 py-6 sm:px-7">
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-25 [background-image:radial-gradient(#ff98aa_1px,transparent_1px)] [background-size:19px_19px] [mask-image:linear-gradient(90deg,transparent_25%,black)]" />
      <StreakPet mood={mood} />
      <div className="relative z-10 w-[59%]">
        <h2 className="flex items-center gap-2 text-sm font-extrabold tracking-[.14em] text-[#ffc2cf] uppercase"><Icon name="fire" size={17} /> Gym streak</h2>
        <div aria-live="polite"><p className="mt-4 flex items-center gap-2"><strong className="text-[65px] leading-[.9] font-extrabold tracking-[-.09em] tabular-nums sm:text-[83px]">{streak}</strong><span className="text-[#ffab73]"><Icon name="fire" size={30} /></span></p><p className="mt-2 text-xl leading-tight font-extrabold tracking-tight sm:text-[26px]">{streak === 1 ? 'Day' : 'Days'} in a row</p><p className="mt-2 max-w-[170px] text-sm leading-snug text-[#f6d5e0]">{petMessage}</p></div>
        <button type="button" aria-disabled={doneToday} className={`${doneToday ? 'inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-[#ff9cb1]/40 bg-[#381322] px-3 font-bold aria-disabled:cursor-default' : primary} mt-4 text-sm`} onClick={() => { if (!doneToday) checkIn() }}><Icon name={doneToday ? 'check' : 'plus'} size={17} /> {doneToday ? 'Checked in' : 'Check in today'}</button>
      </div>
    </div>
    <div className="p-4 sm:px-5">
      <p className={`mb-2 text-sm font-semibold ${muted}`}>Last 7 days</p>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {Array.from({ length: 7 }, (_, i) => {
        const date = offset(i - 6)
        const done = gymDays.has(dayKey(date))
        return <div key={i} aria-label={`${dateLabel(date, { weekday: 'long', month: 'short', day: 'numeric' })}: ${done ? 'checked in' : 'not checked in'}`} className={`flex h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-[9px] border text-xs font-bold ${done ? 'border-strong bg-streak-start/50 text-[#ffadbe]' : i === 6 ? 'border-dashed border-brand-light/65 bg-elevated text-brand-light' : 'border-card-line bg-elevated text-secondary'}`}><span>{dateLabel(date, { weekday: 'short' }).slice(0, 2)}</span>{done ? <Icon name="check" size={14} /> : <span aria-hidden="true" className="my-[5px] block size-1 rounded-full bg-current" />}</div>
      })}
      </div>
    </div>
  </section>
}

function Hydration({ water, add }: { water: number; add: (amount: number) => void }) {
  const id = useId()
  const fill = Math.min(1, water / goals.water)
  const percent = Math.floor(fill * 100)
  return <section aria-labelledby={id} className={`${panel} flex min-w-0 flex-col bg-[radial-gradient(ellipse_at_50%_72%,#27111e,transparent_68%)] p-4 sm:p-5`}>
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><p className="flex items-center gap-1.5 text-sm font-extrabold tracking-[.12em] text-accent-text uppercase"><Icon name="water" size={16} /> Hydration</p><h2 id={id} className="mt-1 text-[23px] leading-tight font-extrabold tracking-[-.045em] sm:text-[27px]">Fuel the fire.</h2></div>
      <p aria-live="polite" className="shrink-0 text-right tabular-nums"><strong className="text-[24px] leading-none tracking-tight">{(water / 1000).toFixed(2)}</strong><span className="ml-1 text-sm font-semibold text-secondary">/ 3.00 L</span></p>
    </div>
    <div className="relative mx-auto my-1 flex min-h-[203px] w-full max-w-[285px] flex-1 items-center justify-center sm:my-2" role="meter" aria-label="Hydration toward your 3-liter daily goal" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${water} of 3000 milliliters`}>
      <HydrationTank fill={fill} amount={water} />
      <span aria-hidden="true" className="pointer-events-none absolute top-[54%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-[29px] leading-none font-extrabold tracking-tight tabular-nums text-white [text-shadow:0_2px_8px_#16070c]">{percent}%</span>
    </div>
    <p className="mb-2 flex items-center justify-between gap-2 text-sm font-bold"><span>Add water</span><span aria-live="polite" className="text-sm font-medium text-secondary">{water >= goals.water ? 'Goal reached' : `${number(goals.water - water)} ml to go`}</span></p>
    <div className="grid grid-cols-3 gap-2">{[250, 500, 1000].map((ml, i) => <button key={ml} type="button" aria-label={`Log ${ml === 1000 ? '1 liter' : `${ml} milliliters`} of water`} onClick={() => add(ml)} className={`flex min-h-12 flex-col items-center justify-center rounded-[10px] border text-sm leading-tight font-extrabold transition-colors active:scale-[.97] ${i === 0 ? `${primary} gap-0 px-1` : 'border-strong bg-surface hover:bg-tertiary'}`}>+{ml === 1000 ? '1' : ml}<span className="text-sm font-semibold">{ml === 1000 ? 'L' : 'ml'}</span></button>)}</div>
  </section>
}

function LogDialog({ initial, close, save, checkedIn }: { initial: Kind; close: () => void; save: (kind: Kind, value: number, name?: string) => void; checkedIn: boolean }) {
  const [kind, setKind] = useState<Kind>(initial)
  const [value, setValue] = useState('')
  const [name, setName] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const info = trackers.find(t => t.id === kind)!
  function submit(event: FormEvent) {
    event.preventDefault()
    if (kind === 'gym' && checkedIn) return
    const amount = kind === 'gym' ? 1 : Number(value)
    if (Number.isFinite(amount) && amount > 0 && (kind !== 'diet' || name.trim())) save(kind, amount, name.trim() || undefined)
  }
  return <dialog ref={dialog} aria-labelledby="log-title" onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }} className="m-auto w-[480px] max-w-[calc(100%-2rem)] rounded-[22px] border border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-black/65">
    <form onSubmit={submit} className="p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3"><div><h2 id="log-title" className="text-2xl font-extrabold tracking-tight">Log activity</h2><p className={`mt-1 text-sm ${muted}`}>{dateLabel(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</p></div><button type="button" aria-label="Close dialog" onClick={close} className="grid size-11 place-items-center rounded-lg hover:bg-surface"><Icon name="close" /></button></div>
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Activity type">{trackers.map(t => <button key={t.id} type="button" aria-pressed={kind === t.id} onClick={() => { setKind(t.id); setValue(''); setName('') }} className={`min-h-11 rounded-lg border px-2 text-sm font-bold ${kind === t.id ? 'border-brand-light bg-streak-start/60' : 'border-line hover:bg-surface'}`}>{t.label}</button>)}</div>
      {kind === 'diet' && <label className="mb-4 block text-sm font-semibold">Meal name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Breakfast bowl" className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-elevated px-3 text-sm font-normal placeholder:text-secondary" /></label>}
      {kind === 'gym' ? <p className={`mb-5 text-sm ${muted}`}>{checkedIn ? 'You’ve already checked in today.' : 'Record today’s gym visit to keep your streak going.'}</p> : <label className="block text-sm font-semibold">{kind === 'weight' ? 'Weight (kg)' : kind === 'diet' ? 'Calories (kcal)' : 'Water (ml)'}<input required type="number" min={kind === 'weight' ? '.1' : '1'} max={kind === 'weight' ? 1000 : kind === 'water' ? 10000 : 20000} step={kind === 'weight' ? '.1' : '1'} inputMode={kind === 'weight' ? 'decimal' : 'numeric'} value={value} onChange={e => setValue(e.target.value)} placeholder={kind === 'weight' ? '72.4' : kind === 'diet' ? '450' : '250'} className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-elevated px-3 text-sm font-normal placeholder:text-secondary" /></label>}
      {kind === 'water' && <div className="mt-3 flex flex-wrap gap-2">{[250, 500, 1000].map(ml => <button type="button" key={ml} aria-pressed={value === String(ml)} onClick={() => setValue(String(ml))} className={`${secondary} text-sm aria-pressed:border-brand-light aria-pressed:bg-streak-start/60`}>{ml} ml</button>)}</div>}
      <button type="submit" disabled={kind === 'gym' && checkedIn} className={`${primary} mt-6 w-full text-sm disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:bg-none disabled:text-secondary`}>{kind === 'gym' ? 'Confirm check-in' : info.action}</button>
    </form>
  </dialog>
}

export default function App() {
  const [page, setPage] = useState<Page>('overview')
  const [log, setLog] = useState<Kind | null>(null)
  const [notice, setNotice] = useState('')
  const [today, setToday] = useState(() => dayKey())
  const [entries, setEntries] = useState<Entry[]>(loadEntries)
  const [logoFailed, setLogoFailed] = useState(false)
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(entries)) } catch { /* leave data in memory */ }
  }, [entries])
  // Keep previously approved Friend Pods updated when a workout, meal or
  // habit changes on any screen. The Supabase bundle loads only after an
  // explicit Pod consent exists; the rest of JACKED stays fully offline.
  useEffect(() => {
    if (page === 'friends' || !getCloudConfig() || !localStorage.getItem('jacked-friend-pods-consent-v1')) return
    let cancelled = false
    let stop: undefined | (() => void)
    void import('./pods-background-sync').then(({startForegroundPodSync}) => {
      if (!cancelled) stop = startForegroundPodSync(() => entries)
    }).catch(() => {})
    return () => { cancelled = true; stop?.() }
  }, [entries, page])
  useEffect(() => {
    const midnight = offset(1)
    midnight.setHours(0, 0, 0, 0)
    const refresh = () => setToday(dayKey())
    const timer = window.setTimeout(refresh, Math.max(0, midnight.getTime() - Date.now()))
    window.addEventListener('focus', refresh)
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refresh) }
  }, [today])
  const dailyTotal = (kind: Kind) => entries.filter(e => e.date === today && e.kind === kind).reduce((sum, e) => sum + e.value, 0)
  const weights = entries.filter(e => e.kind === 'weight').sort((a, b) => a.date.localeCompare(b.date))
  const gymDays = new Set(entries.filter(e => e.kind === 'gym').map(e => e.date))
  let streak = 0
  for (let i = gymDays.has(today) ? 0 : 1; gymDays.has(dayKey(offset(-i))); i++) streak++
  const calories = dailyTotal('diet')
  const caloriesLeft = Math.max(0, goals.diet - calories)
  const caloriePercent = Math.min(100, Math.floor(calories / goals.diet * 100))
  const calorieNearGoal = caloriePercent >= 85 && caloriesLeft > 0
  const calorieStatus = caloriesLeft === 0 ? 'Goal reached' : `${number(caloriesLeft)} kcal to go`
  const calorieFill = caloriesLeft === 0 ? 'bg-[#83dca5]' : calorieNearGoal ? 'bg-brand-light' : 'bg-[#e7a53c]'
  const water = dailyTotal('water')
  const previous = weights.filter(e => e.date <= dayKey(offset(-7))).at(-1)?.value
  const latest = weights.at(-1)?.value
  const delta = previous !== undefined && latest !== undefined ? Math.round((latest - previous) * 100) / 100 : null
  const values: Record<Kind, string> = { weight: latest === undefined ? '—' : number(latest), diet: number(calories), gym: String(streak), water: liters(water) }
  const notes: Record<Kind, ReactNode> = {
    weight: delta === null ? 'Latest recorded weight' : <><Icon name={delta <= 0 ? 'down' : 'diagonal'} size={15} /><span>{delta < 0 ? '−' : delta > 0 ? '+' : ''}{number(Math.abs(delta))} kg this week</span></>,
    diet: `of ${number(goals.diet)} kcal today`,
    gym: gymDays.has(today) ? 'Checked in today' : 'Current gym streak',
    water: `of ${liters(goals.water)} L today`,
  }
  const active = trackers.find(t => t.id === page)
  const gymPanel = <GymWeek gymDays={gymDays} streak={streak} checkIn={() => save('gym', 1)} />
  const hydrationPanel = <Hydration water={water} add={ml => save('water', ml)} />
  const activity = [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date)).filter(e => page === 'overview' || e.kind === page)
  const nav = [{ id: 'overview' as const, label: 'Overview', icon: 'grid' as const }, ...trackers, { id: 'wellness' as const, label: 'Wellness', icon: 'heart' as const }]
  const toolsNav = [
    {id:'workouts' as const,label:'Workouts',icon:'gym' as const},
    {id:'macros' as const,label:'Macros',icon:'food' as const},
    {id:'habits' as const,label:'Habits',icon:'target' as const},
    {id:'goals' as const,label:'Goals & Skills',icon:'chart' as const},
    {id:'insights' as const,label:'Insights',icon:'chart' as const},
    {id:'friends' as const,label:'Friend Progress',icon:'users' as const},
    {id:'settings' as const,label:'Settings & Backup',icon:'settings' as const},
  ]
  const activeTool=toolsNav.find(t=>t.id===page)
  const waterPercent = Math.min(100, Math.floor(water / goals.water * 100))
  function save(kind: Kind, value: number, name?: string) {
    const id = crypto.randomUUID()
    const date = dayKey()
    setToday(date)
    setEntries(all => kind === 'gym' && all.some(e => e.kind === 'gym' && e.date === date) ? all : [
      ...(kind === 'weight' ? all.filter(e => e.kind !== 'weight' || e.date !== date) : all),
      { id, kind, date, value, name },
    ])
    setLog(null)
    setNotice(kind === 'gym' ? 'Gym check-in recorded.' : `${trackers.find(t => t.id === kind)!.label} entry saved.`)
  }
  // Import from a specific user-approved Health Connect record or confirmed BLE weigh-in.
  function syncWeight(kg: number, source: string, id: string, timestamp: number) {
    if (!Number.isFinite(kg) || kg < 10 || kg > 250 || !Number.isFinite(timestamp)) return
    const date = dayKey(new Date(timestamp))
    setEntries(all => {
      if (all.some(e => e.id === id)) return all
      return [...all.filter(e => e.kind !== 'weight' || e.date !== date), { id, kind:'weight', date, value:Math.round(kg*100)/100, name:source }]
    })
    setNotice('Weight imported from ' + source)
  }
  return <div className="min-h-screen lg:grid lg:grid-cols-[218px_minmax(0,1fr)]"><Intro/>
    <aside className="border-b border-card-line bg-elevated lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4 lg:px-6 lg:pt-8 lg:pb-12"><span className="grid size-10 shrink-0 place-items-center rounded-[11px] border border-strong bg-[#26141e] text-ink">{logoFailed ? <span aria-hidden="true" className="text-sm font-extrabold">J</span> : <img alt="" src="./grind-mode.svg" width="29" height="29" onError={() => setLogoFailed(true)} />}</span><span className="text-[19px] leading-none font-extrabold tracking-[-.045em] uppercase">JACKED</span></div>
      <p className={`mb-2 hidden px-7 text-sm font-bold tracking-[.12em] uppercase lg:block ${muted}`}>Workspace</p>
      <nav aria-label="Fitness tracker" className="gm-tools-nav flex gap-1 overflow-x-auto px-3 pb-3 lg:grid lg:overflow-visible lg:gap-2 lg:px-4">
        {nav.map(n => <button type="button" key={n.id} aria-current={page === n.id ? 'page' : undefined} onClick={() => { setPage(n.id); window.scrollTo(0, 0) }} className={`flex shrink-0 min-h-11 items-center gap-2 rounded-[9px] border px-2.5 text-left text-sm font-semibold sm:px-3 lg:gap-3 ${page === n.id ? 'border-strong bg-[#291522] text-[#ff92a4]' : `border-transparent ${muted} hover:bg-surface hover:text-ink`}`}><Icon name={n.icon} size={18} />{n.label}</button>)}
      </nav>
      <p className="mb-2 hidden px-7 pt-4 text-sm font-bold uppercase tracking-[.12em] text-secondary lg:block">More tools</p>
      <nav aria-label="Growth tools" className="gm-tools-nav flex gap-1 overflow-x-auto px-3 pb-3 lg:grid lg:gap-2 lg:px-4">
        {toolsNav.map(n=><button type="button" key={n.id} aria-current={page===n.id?'page':undefined} onClick={()=>{setPage(n.id);window.scrollTo(0,0)}} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-[9px] border px-2.5 text-left text-sm font-semibold sm:px-3 lg:gap-3 ${page===n.id?'border-strong bg-[#291522] text-[#ff92a4]':'border-transparent text-secondary hover:bg-surface hover:text-ink'}`}><Icon name={n.icon} size={18}/>{n.label}</button>)}
      </nav>
      <button type="button" aria-current={page==='creator'?'page':undefined} onClick={()=>{setPage('creator');window.scrollTo(0,0)}} className={`mx-3 mb-2 flex min-h-11 shrink-0 items-center gap-2 rounded-[9px] border px-3 text-left text-sm font-semibold lg:mx-4 ${page==='creator'?'border-strong bg-[#291522] text-[#ff92a4]':'border-transparent text-secondary hover:bg-surface hover:text-ink'}`}><Icon name="sparkles" size={18}/> Creator &amp; About</button>
      <div className="mt-auto hidden px-5 pb-6 lg:block"><div className="flex items-center gap-3 border-t border-card-line pt-5"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sm font-extrabold text-ink">ME</span><div><p className="text-sm font-bold">Personal space</p><p className={`text-sm ${muted}`}>Local session</p></div></div></div>
    </aside>

    <main className="mx-auto w-full max-w-[1480px] min-w-0 px-4 pt-6 pb-9 sm:px-7 lg:px-8 lg:pt-9 xl:px-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><div className={`mb-2 flex items-center gap-2 text-sm font-semibold ${muted}`}><Icon name="calendar" size={16} />{dateLabel(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</div><h1 className="text-[34px] leading-[1.04] font-extrabold tracking-[-.06em] sm:text-[42px]">{page === 'creator' ? 'Creator & About' : page === 'wellness' ? 'Wellness & Recovery' : activeTool ? activeTool.label : active ? active.label : 'Today’s overview'}</h1></div>
        {!activeTool && page !== 'wellness' && page !== 'creator' && <button className={`${primary} text-sm`} onClick={() => setLog(active?.id ?? 'weight')}><Icon name="plus" size={19} /> {active?.action ?? 'Log activity'}</button>}
      </header>

      {page === 'overview' && <>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">{gymPanel}{hydrationPanel}</div>

        <section aria-labelledby="snapshot" className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2 id="snapshot" className="text-[21px] font-extrabold tracking-[-.035em]">Daily snapshot</h2><span className={`text-sm font-medium ${muted}`}>Today at a glance</span></div>
          <div className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 xl:grid-cols-4 xl:gap-4">
            {trackers.map(t => <button key={t.id} type="button" onClick={() => { setPage(t.id); window.scrollTo(0, 0) }} className={`${panel} group min-w-0 p-4 text-left transition-colors hover:border-brand-light/65 sm:px-[18px]`}>
              <div className="flex items-center gap-2.5"><span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${t.color}`}><Icon name={t.id === 'gym' ? 'fire' : t.icon} size={18} /></span><span className="text-sm font-bold">{t.id === 'gym' ? 'Gym streak' : t.label}</span><span className={`ml-auto ${muted} group-hover:text-accent-text`}><Icon name="diagonal" size={15} /></span></div>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5"><strong className="text-[31px] leading-none font-extrabold tracking-[-.065em] tabular-nums">{values[t.id]}</strong><span className={`text-sm font-semibold ${muted}`}>{t.id === 'gym' && streak === 1 ? 'day' : t.unit}</span></p>
              <p className={`mt-2 flex items-center gap-1.5 text-sm ${t.id === 'weight' ? 'font-semibold text-[#a7e9c1]' : muted}`}>{notes[t.id]}</p>
              {(t.id === 'diet' || t.id === 'water') && <div aria-hidden="true" className="mt-3 h-[5px] overflow-hidden rounded-full bg-surface"><div className={`h-full rounded-full transition-all duration-700 ${t.id === 'diet' ? calorieFill : 'bg-water-blue'}`} style={{ width: `${t.id === 'diet' ? caloriePercent : waterPercent}%` }} /></div>}
              {t.id === 'diet' && <p className={`mt-2 text-sm font-bold ${caloriesLeft === 0 ? 'text-[#a7e9c1]' : calorieNearGoal ? 'text-brand-light' : muted}`}>{calorieStatus}</p>}
            </button>)}
          </div>
        </section>
      </>}

      {(page === 'overview' || page === 'weight') && <div className={`mt-5 ${page === 'weight' ? 'max-w-3xl' : ''}`}><WeightChart entries={weights} /></div>}
      {page === 'weight' && <div className="mt-5 max-w-3xl"><ScaleCard onWeightSync={syncWeight} /></div>}
      {page === 'gym' && <div className="max-w-3xl">{gymPanel}</div>}
      {page === 'wellness' && <WellnessOverview entries={entries} water={water} calories={calories} onWeightSync={syncWeight} />}
      {page === 'creator' && <CreatorPage onNavigate={target=>{setPage(target as Page);window.scrollTo(0,0)}} />}
      {activeTool && <Suspense fallback={<div role="status" className="rounded-xl border border-card-line bg-card p-6 text-sm text-secondary">Opening {activeTool.label}…</div>}><ExtraFeatures page={page as ToolPage} entries={entries} onLogCalories={(name,kcal)=>save('diet',kcal,name)}/></Suspense>}
      {page === 'water' && <div className="max-w-lg">{hydrationPanel}</div>}
      {page === 'diet' && <section className={`${panel} max-w-3xl p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold tracking-tight">Today’s nutrition</h2><p className={`mt-1 text-sm ${muted}`}>{notes.diet}</p></div><p><strong className="text-4xl font-extrabold tracking-tight">{values.diet}</strong> <span className={`text-sm font-semibold ${muted}`}>kcal</span></p></div>
        <div role="progressbar" aria-label="Calories toward daily goal" aria-valuenow={caloriePercent} aria-valuetext={`${number(calories)} of ${number(goals.diet)} kcal logged`} className="mt-5 h-2 overflow-hidden rounded-full bg-surface"><div className={`h-full rounded-full transition-all duration-700 ${calorieFill}`} style={{ width: `${caloriePercent}%` }} /></div>
        <div aria-live="polite" className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm"><p className={`font-bold ${caloriesLeft === 0 ? 'text-[#a7e9c1]' : calorieNearGoal ? 'text-brand-light' : 'text-ink'}`}>{calorieNearGoal ? `Almost there — ${calorieStatus}` : calorieStatus}</p><span className={muted}>{caloriePercent}% of daily goal</span></div>
      </section>}

      {!activeTool && page !== 'wellness' && page !== 'creator' && <section className={`${panel} mt-5 p-5 sm:p-6 ${page === 'overview' ? '' : 'max-w-3xl'}`}>
        <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-[19px] font-bold tracking-[-.025em]">{page === 'overview' ? 'Recent activity' : 'Log history'}</h2><button className={`${secondary} text-sm`} onClick={() => setLog(active?.id ?? 'weight')}><Icon name="plus" size={16} /> Add entry</button></div>
        {activity.length ? <ul className="divide-y divide-card-line">{(page === 'overview' ? activity.slice(0, 4) : activity).map(e => {
          const t = trackers.find(item => item.id === e.kind)!
          return <li key={e.id} className="flex min-w-0 items-center gap-3 py-3"><span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${t.color}`}><Icon name={t.icon} size={17} /></span><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{e.name || t.action}</p><p className={`text-sm ${muted}`}>{e.date === today ? 'Today' : dateLabel(new Date(`${e.date}T12:00:00`), { month: 'short', day: 'numeric' })}</p></div><span className="shrink-0 text-sm font-bold">{entryValue(e)}</span></li>
        })}</ul> : <p className={`py-5 text-sm ${muted}`}>No entries yet. Add one to get started.</p>}
      </section>}
      <footer className={`mt-5 flex flex-wrap items-center justify-between gap-3 text-sm ${muted}`}><span>Your entries are saved on this device. Export a backup before clearing app data.</span><button type="button" onClick={()=>{setPage('creator');window.scrollTo(0,0)}} className="min-h-11 text-sm font-semibold text-accent-text">JACKED · By Naveen</button></footer>
    </main>
    <div aria-live="polite" className="sr-only">{notice}</div>
    {log && <LogDialog initial={log} checkedIn={gymDays.has(today)} close={() => setLog(null)} save={save} />}
  </div>
}