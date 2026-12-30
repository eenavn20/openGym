export function toggleAttendance(map, day, now = Date.now()) {
  return { ...map, [day]: { present: !map?.[day]?.present, _ts: now } }
}
export function attendanceCount(map, from, through) {
  return Object.entries(map || {}).filter(([day, entry]) => day >= from && day <= through && entry?.present === true).length
}
