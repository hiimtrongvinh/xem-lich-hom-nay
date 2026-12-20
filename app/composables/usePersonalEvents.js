import { onMounted } from 'vue'
import { convertSolar2Lunar, convertLunar2Solar, getLunarMonthDays } from '~/utils/lunar'

const STORAGE_KEY = 'xem-lich-personal-events'

export function usePersonalEvents() {
  const events = useState('personal-events', () => [])
  const initialized = useState('personal-events-init', () => false)

  function initEvents() {
    if (initialized.value || typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          events.value = parsed
        }
      }
    } catch {
      events.value = []
    }
    initialized.value = true
  }

  onMounted(() => {
    initEvents()
  })

  function persist() {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events.value))
    } catch {
      // Ignore storage quota errors
    }
  }

  function addEvent(payload) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    events.value = [...events.value, { id, ...payload }]
    persist()
  }

  function updateEvent(id, payload) {
    events.value = events.value.map(evt => (evt.id === id ? { ...evt, ...payload, id } : evt))
    persist()
  }

  function deleteEvent(id) {
    events.value = events.value.filter(evt => evt.id !== id)
    persist()
  }

  function getEventsForDate(solarDate) {
    if (!solarDate || events.value.length === 0) return []
    const sDay = solarDate.getDate()
    const sMonth = solarDate.getMonth() + 1
    const sYear = solarDate.getFullYear()
    const [lDay, lMonth, lYear, lLeap] = convertSolar2Lunar(sDay, sMonth, sYear)
    const isLunarLeap = lLeap === 1

    return events.value.filter((evt) => {
      if (evt.calendarType === 'solar') {
        if (evt.month !== sMonth) return false
        if (!evt.repeatYearly) {
          return evt.day === sDay && evt.year === sYear
        }
        const monthDays = new Date(sYear, sMonth, 0).getDate()
        return sDay === Math.min(evt.day, monthDays)
      } else {
        if (evt.month !== lMonth) return false
        if (!evt.repeatYearly) {
          return evt.day === lDay && evt.year === lYear && Boolean(evt.isLeap) === isLunarLeap
        }
        if (Boolean(evt.isLeap) !== isLunarLeap) return false
        const monthDays = getLunarMonthDays(lMonth, lYear, lLeap)
        return monthDays > 0 && lDay === Math.min(evt.day, monthDays)
      }
    })
  }

  function getNextOccurrence(evt, fromDate) {
    const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
    const startYear = base.getFullYear()

    if (evt.calendarType === 'solar') {
      if (!evt.repeatYearly) {
        const target = new Date(evt.year, evt.month - 1, evt.day)
        if (
          target.getFullYear() !== evt.year ||
          target.getMonth() !== evt.month - 1 ||
          target.getDate() !== evt.day
        ) {
          return null
        }
        return target >= base ? target : null
      }
      for (let offset = 0; offset <= 4; offset++) {
        const y = startYear + offset
        const monthDays = new Date(y, evt.month, 0).getDate()
        const effectiveDay = Math.min(evt.day, monthDays)
        const candidate = new Date(y, evt.month - 1, effectiveDay)
        if (candidate >= base) {
          return candidate
        }
      }
      return null
    } else {
      const leapFlag = evt.isLeap ? 1 : 0
      if (!evt.repeatYearly) {
        const res = convertLunar2Solar(evt.day, evt.month, evt.year, leapFlag)
        if (res[0] === 0) return null
        const target = new Date(res[2], res[1] - 1, res[0])
        return target >= base ? target : null
      }
      for (let offset = -1; offset <= 5; offset++) {
        const lYear = startYear + offset
        const monthDays = getLunarMonthDays(evt.month, lYear, leapFlag)
        if (monthDays === 0) continue
        const effectiveDay = Math.min(evt.day, monthDays)
        const res = convertLunar2Solar(effectiveDay, evt.month, lYear, leapFlag)
        if (res[0] !== 0) {
          const candidate = new Date(res[2], res[1] - 1, res[0])
          if (candidate >= base) return candidate
        }
      }
      return null
    }
  }

  function getUpcomingPersonalEvents(fromDate) {
    const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
    const results = []

    events.value.forEach((evt) => {
      const nextSolar = getNextOccurrence(evt, base)
      if (!nextSolar) return
      const daysLeft = Math.round((nextSolar.getTime() - base.getTime()) / (1000 * 3600 * 24))
      const y = nextSolar.getFullYear()
      const m = String(nextSolar.getMonth() + 1).padStart(2, '0')
      const d = String(nextSolar.getDate()).padStart(2, '0')

      results.push({
        id: evt.id,
        name: evt.title,
        isPersonal: true,
        rawEvent: evt,
        daysLeft,
        solarStr: `${nextSolar.getDate()}/${nextSolar.getMonth() + 1}/${y}`,
        lunarLabel: evt.calendarType === 'lunar'
          ? `${String(evt.day).padStart(2, '0')}/${String(evt.month).padStart(2, '0')}${evt.isLeap ? ' (Nhuận)' : ''} Âm`
          : null,
        url: `/ngay/${y}-${m}-${d}`
      })
    })

    return results.sort((a, b) => a.daysLeft - b.daysLeft)
  }

  return {
    events,
    initEvents,
    addEvent,
    updateEvent,
    deleteEvent,
    getEventsForDate,
    getUpcomingPersonalEvents
  }
}
