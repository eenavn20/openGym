import { describe, it, expect } from 'vitest'
import { toggleAttendance, attendanceCount } from './gym-attendance.js'
describe('gym attendance', () => {
  it('toggles one day without losing other days', () => {
    const a = toggleAttendance({}, '2027-01-01', 1)
    expect(a['2027-01-01'].present).toBe(true)
    expect(toggleAttendance(a, '2027-01-01', 2)['2027-01-01'].present).toBe(false)
  })
  it('counts present days in date range only', () => {
    const a = { '2027-01-01':{present:true}, '2027-01-02':{present:false}, '2027-01-03':{present:true} }
    expect(attendanceCount(a,'2027-01-02','2027-01-03')).toBe(1)
  })
})
