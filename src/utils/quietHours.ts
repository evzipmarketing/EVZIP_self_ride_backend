/** Asia/Kolkata has no DST — fixed UTC+5:30. Quiet hours: 22:00–07:00 IST. */
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000
const QUIET_START_MINS = 22 * 60
const QUIET_END_MINS = 7 * 60

type IstParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

function toIstParts(date: Date): IstParts {
  const ist = new Date(date.getTime() + IST_OFFSET_MS)
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth() + 1,
    day: ist.getUTCDate(),
    hour: ist.getUTCHours(),
    minute: ist.getUTCMinutes(),
  }
}

function fromIstParts(year: number, month: number, day: number, hour: number, minute: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MS)
}

export function isQuietHoursIst(date: Date): boolean {
  const { hour, minute } = toIstParts(date)
  const mins = hour * 60 + minute
  return mins >= QUIET_START_MINS || mins < QUIET_END_MINS
}

/** Next 07:00 Asia/Kolkata at or after `date` when currently in quiet hours. */
export function nextQuietHoursEndIst(date: Date): Date {
  const c = toIstParts(date)
  const mins = c.hour * 60 + c.minute
  if (mins < QUIET_END_MINS) {
    return fromIstParts(c.year, c.month, c.day, 7, 0)
  }
  const noonUtc = Date.UTC(c.year, c.month - 1, c.day, 12, 0, 0)
  const nextDay = new Date(noonUtc + 24 * 60 * 60 * 1000)
  return fromIstParts(nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate(), 7, 0)
}
