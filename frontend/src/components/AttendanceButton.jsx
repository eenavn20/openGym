import { useEffect, useState } from 'react'
import { Button } from './ui.jsx'
import { todayISO, isoOf, weekStartOf, weekDayOffset } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { toggleAttendance, attendanceCount } from '../lib/gym-attendance.js'

export default function AttendanceButton({ S, onMembership }) {
  const [day, setDay] = useState(todayISO)
  useEffect(() => {
    const refresh = () => setDay(todayISO())
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [])
  const present = S.gymAttendance?.[day]?.present === true
  const start = new Date(day + 'T12:00:00')
  start.setDate(start.getDate() - weekDayOffset(start.getDay(), weekStartOf(S)))
  const count = attendanceCount(S.gymAttendance, isoOf(start), day)
  return <div data-gym-attendance style={{ display: 'grid', gap: 8 }}>
    <Button type="button" variant={present ? 'tinted' : 'primary'} icon={present ? 'check' : 'plus'}
      aria-pressed={present} onClick={() => {
        const current = todayISO()
        setDay(current)
        useStore.getState().update(s => { s.gymAttendance = toggleAttendance(s.gymAttendance, current) })
      }}>{present ? t('Checked in today') : t('Check in')}</Button>
    <div className="small muted" aria-live="polite">{t('Gym visits this week')}: {count}{present ? ' · ' + t('Tap to undo') : ''}</div>
    <Button type="button" variant="ghost" size="sm" onClick={onMembership}>{t('Gym membership cards')}</Button>
  </div>
}
