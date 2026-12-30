import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { todayISO } from '../lib/format.ts'
import { Button } from './ui.jsx'

const initialGoals = {
  calories: 3500, protein: 120, waterMl: 3000,
  habits: [{ id: 'learn', name: 'Read or learn' }, { id: 'sleep', name: 'Sleep routine' }, { id: 'move', name: 'Move or recover' }],
}
const nonnegative = x => Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0
const percentage = (v, goal) => Math.min(100, 100 * v / Math.max(1, goal))
export default function DailyFitnessPanel({ S }) {
  const [day, setDay] = useState(todayISO)
  const [showTargets, setShowTargets] = useState(false)
  const [mealFormOpen, setMealFormOpen] = useState(false)
  const [habitName, setHabitName] = useState('')
  const [meal, setMeal] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' })
  useEffect(() => {
    const refresh = () => setDay(todayISO())
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [])

  const goals = { ...initialGoals, ...(S.fitnessGoals || {}) }
  const habits = Array.isArray(goals.habits) ? goals.habits : initialGoals.habits
  const today = S.dailyFitness?.[day] || {}
  const meals = Array.isArray(today.meals) ? today.meals : []
  const marked = today.habits || {}
  const sums = meals.reduce((n, item) => {
    for (const key of ['calories', 'protein', 'carbs', 'fat']) n[key] += nonnegative(item[key])
    return n
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 })
  const water = nonnegative(today.waterMl)
  const finished = habits.filter(h => marked[h.id]).length
    + Number(sums.calories >= goals.calories) + Number(sums.protein >= goals.protein)
    + Number(water >= goals.waterMl)
  const available = habits.length + 3

  const changeToday = fn => useStore.getState().update(s => {
    const current = s.dailyFitness?.[day] || {}
    s.dailyFitness = { ...(s.dailyFitness || {}), [day]: { ...current, ...fn(current), _ts: Date.now() } }
  })
  const changeTargets = patch => useStore.getState().update(s => {
    s.fitnessGoals = { ...initialGoals, ...(s.fitnessGoals || {}), ...patch }
  })
  const submitMeal = e => {
    e.preventDefault()
    if (!meal.name.trim()) return
    const record = {
      id: 'meal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      name: meal.name.trim(),
      calories: nonnegative(meal.calories), protein: nonnegative(meal.protein),
      carbs: nonnegative(meal.carbs), fat: nonnegative(meal.fat),
    }
    changeToday(old => ({ meals: [...(old.meals || []), record] }))
    setMeal({ name: '', calories: '', protein: '', carbs: '', fat: '' })
    setMealFormOpen(false)
  }

  return <section className="card" data-daily-fitness aria-label="Daily fitness goals">
    <div className="row between" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
      <div><strong>Daily goals</strong><div className="small muted">{finished} of {available} completed · {day}</div></div>
      <Button type="button" size="sm" variant="ghost" aria-expanded={showTargets} onClick={() => setShowTargets(x => !x)}>
        {showTargets ? 'Done' : 'Edit goals'}
      </Button>
    </div>
    <div role="progressbar" aria-label="Daily completion" aria-valuemin={0} aria-valuemax={available} aria-valuenow={finished}
      style={{ height: 8, borderRadius: 8, background: 'var(--line)', overflow: 'hidden', margin: '12px 0' }}>
      <div style={{ width: percentage(finished, available) + '%', height: '100%', background: 'var(--accent, #a3e635)', transition: 'width .25s' }} />
    </div>
    <div style={{ display: 'grid', gap: 14 }}>
      <div>
        <div className="row between" style={{ gap: 10 }}><strong>Hydration</strong>
          <span className="small muted">{(water / 1000).toFixed(2)} / {(goals.waterMl / 1000).toFixed(2)} L</span></div>
        <div role="progressbar" aria-label="Water progress" aria-valuemin={0} aria-valuemax={goals.waterMl} aria-valuenow={Math.min(water, goals.waterMl)}
          style={{ height: 9, borderRadius: 9, background: 'var(--line)', overflow: 'hidden', margin: '8px 0' }}>
          <div style={{ width: percentage(water, goals.waterMl) + '%', height: '100%', transition: 'width .3s', background: 'var(--blue, #60a5fa)' }} />
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Button size="sm" variant="tinted" onClick={() => changeToday(old => ({ waterMl: nonnegative(old.waterMl) + 250 }))}>+250 mL</Button>
          <Button size="sm" variant="tinted" onClick={() => changeToday(old => ({ waterMl: nonnegative(old.waterMl) + 500 }))}>+500 mL</Button>
          <Button size="sm" variant="ghost" disabled={!water} onClick={() => changeToday(old => ({ waterMl: Math.max(0, nonnegative(old.waterMl) - 250) }))}>Undo</Button>
        </div>
      </div>
      <div className="row between" style={{ gap: 10, flexWrap: 'wrap' }}>
        <div><strong>Nutrition</strong><div className="small muted">{Math.round(sums.calories)} / {goals.calories} kcal · {Math.round(sums.protein)} / {goals.protein} g protein</div>
          <div className="small muted">Carbs: {Math.round(sums.carbs)} g · Fat: {Math.round(sums.fat)} g</div></div>
        <Button size="sm" icon="plus" onClick={() => setMealFormOpen(x => !x)} aria-expanded={mealFormOpen}>Log meal</Button>
      </div>
      {mealFormOpen && <form onSubmit={submitMeal} style={{ display: 'grid', gap: 8 }}>
        <label>Meal name<input className="inp" required maxLength={80} value={meal.name} onChange={e => setMeal(m => ({ ...m, name: e.target.value }))} /></label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {['calories', 'protein', 'carbs', 'fat'].map(key => <label key={key}>{key === 'calories' ? 'Calories (kcal)' : key === 'fat' ? 'Fat (g)' : key[0].toUpperCase() + key.slice(1) + ' (g)'}
            <input className="inp" type="number" inputMode="decimal" min="0" step="any" required value={meal[key]} onChange={e => setMeal(m => ({ ...m, [key]: e.target.value }))} /></label>)}
        </div>
        <Button type="submit" variant="primary">Save meal</Button>
      </form>}
      {meals.length > 0 && <div style={{ display: 'grid', gap: 5 }}>
        {meals.map(item => <div className="row between" key={item.id} style={{ gap: 8 }}>
          <span className="small">{item.name} · {Math.round(item.calories)} kcal</span>
          <Button variant="ghost" size="sm" onClick={() => changeToday(old => ({ meals: (old.meals || []).filter(m => m.id !== item.id) }))}>Remove</Button>
        </div>)}
      </div>}
      <div><strong>Habits</strong><div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
        {habits.map(h => <Button key={h.id} variant={marked[h.id] ? 'tinted' : 'ghost'}
          aria-pressed={!!marked[h.id]}
          onClick={() => changeToday(old => ({ habits: { ...(old.habits || {}), [h.id]: !old.habits?.[h.id] } }))}>
          {marked[h.id] ? '✓ ' : '○ '}{h.name}</Button>)}
      </div></div>
      {showTargets && <div style={{ display: 'grid', gap: 9, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
        {[['calories','Calorie target (kcal)'],['protein','Protein target (g)'],['waterMl','Hydration target (mL)']].map(([key, label]) =>
          <label key={key}>{label}<input className="inp" type="number" min="1" step="1" key={key + '-' + goals[key]} defaultValue={goals[key]}
            onBlur={e => { const amount = Math.round(nonnegative(e.target.value)); if (amount > 0 && amount !== goals[key]) changeTargets({ [key]: amount }) }} /></label>)}
        <form onSubmit={e => {
          e.preventDefault()
          if (!habitName.trim()) return
          changeTargets({ habits: [...habits, { id: 'habit-' + Date.now(), name: habitName.trim() }] })
          setHabitName('')
        }} style={{ display: 'grid', gap: 6 }}>
          <label>New habit<input className="inp" maxLength={60} value={habitName} onChange={e => setHabitName(e.target.value)} /></label>
          <Button type="submit" size="sm" disabled={!habitName.trim()}>Add habit</Button>
        </form>
        {habits.map(h => <div className="row between" key={h.id} style={{ gap: 8 }}>
          <span className="small">{h.name}</span>
          <Button size="sm" variant="ghost" onClick={() => changeTargets({ habits: habits.filter(item => item.id !== h.id) })}>Remove</Button>
        </div>)}
      </div>}
    </div>
  </section>
}
