<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getLunarDayInfo, solarHolidays, lunarHolidays } from '~/utils/lunar'
import { usePersonalEvents } from '~/composables/usePersonalEvents'

const route = useRoute()
const router = useRouter()
const { getEventsForDate } = usePersonalEvents()

const todayState = useState('today-state', () => new Date())
const activeTab = ref('good')
const activeTooltip = ref(null)

onMounted(() => {
  todayState.value = new Date()
})

// Parse route param: yyyy-mm
const monthData = computed(() => {
  const monthStr = route.params.month
  let year = todayState.value.getFullYear()
  let month = todayState.value.getMonth() + 1 // 1-indexed
  
  if (monthStr) {
    try {
      const parts = monthStr.split('-')
      if (parts.length === 2) {
        year = parseInt(parts[0], 10)
        month = parseInt(parts[1], 10)
      }
    } catch (e) {}
  }
  return { year, month }
})

// Set activeDate to the 1st of that month to feed the CalendarGrid
const activeDate = computed(() => {
  return new Date(monthData.value.year, monthData.value.month - 1, 1)
})

// Generate list of days in the month
const daysInMonth = computed(() => {
  const list = []
  const { year, month } = monthData.value
  const totalDays = new Date(year, month, 0).getDate()
  
  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(year, month - 1, d)
    list.push(getLunarDayInfo(date))
  }
  return list
})

// Filter good (Hoàng đạo) and bad (Hắc đạo) days
const hoangDaoDays = computed(() => {
  return daysInMonth.value.filter(day => day.isHoangDao)
})

const hacDaoDays = computed(() => {
  return daysInMonth.value.filter(day => day.isHacDao)
})

// Find holidays and personal events in current month
const monthEvents = computed(() => {
  const list = []
  const { year, month } = monthData.value

  solarHolidays.forEach(h => {
    if (h.month === month) {
      const dayInfo = daysInMonth.value.find(d => d.solarDay === h.day)
      const dd = String(h.day).padStart(2, '0')
      const mm = String(h.month).padStart(2, '0')
      list.push({
        key: `solar-holiday-${mm}-${dd}-${h.name}`,
        day: h.day,
        name: h.name,
        isPersonal: false,
        url: `/ngay/${year}-${mm}-${dd}`,
        dateStr: `${dayInfo ? dayInfo.dayOfWeek + ' ' : ''}ngày ${dd}/${mm}`
      })
    }
  })

  daysInMonth.value.forEach(day => {
    const sDd = String(day.solarDay).padStart(2, '0')
    const sMm = String(day.solarMonth).padStart(2, '0')
    const lDd = String(day.lunarDay).padStart(2, '0')
    const lMm = String(day.lunarMonth).padStart(2, '0')

    lunarHolidays.forEach(h => {
      if (day.lunarDay === h.day && day.lunarMonth === h.month && !day.isLeap) {
        list.push({
          key: `lunar-holiday-${sMm}-${sDd}-${h.name}`,
          day: day.solarDay,
          name: h.name,
          isPersonal: false,
          url: `/ngay/${day.solarYear}-${sMm}-${sDd}`,
          dateStr: `${day.dayOfWeek} ngày ${sDd}/${sMm} tức ngày ${lDd}/${lMm} âm lịch`
        })
      }
    })

    const personalForDay = getEventsForDate(new Date(day.solarYear, day.solarMonth - 1, day.solarDay))
    personalForDay.forEach(evt => {
      list.push({
        key: `personal-${evt.id}-${day.solarDay}`,
        day: day.solarDay,
        name: evt.title,
        isPersonal: true,
        url: `/ngay/${day.solarYear}-${sMm}-${sDd}`,
        dateStr: evt.calendarType === 'lunar'
          ? `${day.dayOfWeek} ngày ${sDd}/${sMm} tức ngày ${lDd}/${lMm}${day.isLeap ? ' nhuận' : ''} âm lịch`
          : `${day.dayOfWeek} ngày ${sDd}/${sMm}`
      })
    })
  })

  return list.sort((a, b) => a.day - b.day || Number(a.isPersonal) - Number(b.isPersonal))
})

// Sync URL when viewed month changes in grid
function handleGridChange({ month, year }) {
  const routeM = String(month + 1).padStart(2, '0')
  const newPath = `/thang/${year}-${routeM}`
  if (route.path !== newPath) {
    router.push(newPath)
  }
}

// Redirect to day view when select-date is emitted
function handleSelectDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  router.push(`/ngay/${y}-${m}-${d}`)
}

useSeoMeta({
  title: () => `Lịch âm tháng ${monthData.value.month} năm ${monthData.value.year} - Xem Ngày Tốt Xấu`,
  description: () => `Tra cứu lịch vạn niên và âm lịch tháng ${monthData.value.month}/${monthData.value.year}. Xem tổng hợp ngày hoàng đạo tốt, ngày hắc đạo, các ngày lễ lớn trong tháng.`
})
</script><template>
  <div class="space-y-6 pt-2">
    <!-- 2-Column Layout matching Home and Day pages -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      
      <!-- Left Column (Col-span-5) - Tabbed Day Summary to prevent scrolling -->
      <div class="lg:col-span-5 flex flex-col order-2 lg:order-1">
        <div class="glass-panel rounded-2xl p-5 border border-slate-200 dark:border-slate-800 h-full flex flex-col lg:min-h-[440px]">
          <!-- Title -->
          <div class="mb-4">
            <h3 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Tổng quan tháng {{ monthData.month }}/{{ monthData.year }}
            </h3>
          </div>

          <!-- Tabs Header -->
          <div class="mb-4 shrink-0">
            <div class="grid grid-cols-[1fr_1fr_1.35fr] sm:grid-cols-[1fr_1fr_1.3fr] bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] sm:text-xs font-bold w-full">
              <button 
                @click="activeTab = 'good'"
                @mouseenter="activeTooltip = 'good'"
                @mouseleave="activeTooltip = null"
                class="px-1.5 sm:px-2 py-2 rounded-lg transition-all whitespace-nowrap"
                :class="activeTab === 'good' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              >
                Ngày Tốt
              </button>
              <button 
                @click="activeTab = 'bad'"
                @mouseenter="activeTooltip = 'bad'"
                @mouseleave="activeTooltip = null"
                class="px-1.5 sm:px-2 py-2 rounded-lg transition-all whitespace-nowrap"
                :class="activeTab === 'bad' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              >
                Ngày Xấu
              </button>
              <button 
                @click="activeTab = 'holiday'; activeTooltip = null"
                class="px-1.5 sm:px-2 py-2 rounded-lg transition-all whitespace-nowrap"
                :class="activeTab === 'holiday' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              >
                Ngày lễ &amp; sự kiện
              </button>
            </div>
          </div>

          <!-- Tabs Body (Uses flex-grow and overflow-y-auto to avoid page scroll) -->
          <div class="flex-grow lg:overflow-hidden lg:relative lg:min-h-[280px]">
            
            <!-- Ngày Hoàng Đạo Tab -->
            <div v-show="activeTab === 'good'" class="lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
              <div
                class="grid transition-all duration-300 ease-out"
                :class="activeTab === 'good' && activeTooltip === 'good' ? 'grid-rows-[1fr] opacity-100 mb-3' : 'grid-rows-[1fr] opacity-100 mb-3 lg:grid-rows-[0fr] lg:opacity-0 lg:mb-0'"
              >
                <div class="overflow-hidden">
                  <p class="text-[11.5px] text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-500/10 leading-relaxed">
                    <strong>Ngày Hoàng Đạo:</strong> Là ngày cát lành có sao tốt hộ trì, thích hợp tiến hành đại sự như cưới hỏi, khởi công, khai trương để thuận lợi cát tường.
                  </p>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <NuxtLink 
                  v-for="day in hoangDaoDays" 
                  :key="day.solarDay"
                  :to="`/ngay/${day.solarYear}-${String(day.solarMonth).padStart(2, '0')}-${String(day.solarDay).padStart(2, '0')}`"
                  class="flex items-center gap-2.5 p-2 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/35 border border-emerald-500/15 rounded-xl transition-all"
                >
                  <span class="w-8 h-8 rounded-lg bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-extrabold text-xs flex items-center justify-center tabular-nums shrink-0">
                    {{ String(day.solarDay).padStart(2, '0') }}
                  </span>
                  <div class="min-w-0">
                    <div class="font-bold text-[11.5px] text-slate-800 dark:text-slate-100 leading-snug truncate">
                      {{ day.dayOfWeek }} ngày {{ String(day.solarDay).padStart(2, '0') }}/{{ String(day.solarMonth).padStart(2, '0') }}
                    </div>
                    <div class="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug truncate">
                      Âm lịch: {{ String(day.lunarDay).padStart(2, '0') }}/{{ String(day.lunarMonth).padStart(2, '0') }} ({{ day.dayCanChi }})
                    </div>
                  </div>
                </NuxtLink>
              </div>
            </div>

            <!-- Ngày Hắc Đạo Tab -->
            <div v-show="activeTab === 'bad'" class="lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
              <div
                class="grid transition-all duration-300 ease-out"
                :class="activeTab === 'bad' && activeTooltip === 'bad' ? 'grid-rows-[1fr] opacity-100 mb-3' : 'grid-rows-[1fr] opacity-100 mb-3 lg:grid-rows-[0fr] lg:opacity-0 lg:mb-0'"
              >
                <div class="overflow-hidden">
                  <p class="text-[11.5px] text-rose-800 dark:text-rose-300 bg-rose-50/80 dark:bg-rose-950/20 p-2.5 rounded-xl border border-rose-500/10 leading-relaxed">
                    <strong>Ngày Hắc Đạo:</strong> Là ngày chịu sự chi phối của hung tinh. Tránh khởi sự các công việc quan trọng, chỉ nên làm việc thường nhật để tránh trắc trở.
                  </p>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <NuxtLink 
                  v-for="day in hacDaoDays" 
                  :key="day.solarDay"
                  :to="`/ngay/${day.solarYear}-${String(day.solarMonth).padStart(2, '0')}-${String(day.solarDay).padStart(2, '0')}`"
                  class="flex items-center gap-2.5 p-2 bg-rose-50/30 dark:bg-rose-950/15 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 border border-rose-500/15 rounded-xl transition-all"
                >
                  <span class="w-8 h-8 rounded-lg bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 font-extrabold text-xs flex items-center justify-center tabular-nums shrink-0">
                    {{ String(day.solarDay).padStart(2, '0') }}
                  </span>
                  <div class="min-w-0">
                    <div class="font-bold text-[11.5px] text-slate-800 dark:text-slate-100 leading-snug truncate">
                      {{ day.dayOfWeek }} ngày {{ String(day.solarDay).padStart(2, '0') }}/{{ String(day.solarMonth).padStart(2, '0') }}
                    </div>
                    <div class="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug truncate">
                      Âm lịch: {{ String(day.lunarDay).padStart(2, '0') }}/{{ String(day.lunarMonth).padStart(2, '0') }} ({{ day.dayCanChi }})
                    </div>
                  </div>
                </NuxtLink>
              </div>
            </div>

            <!-- Ngày Lễ & Sự Kiện Tab -->
            <div v-show="activeTab === 'holiday'" class="lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden space-y-3">
              <div v-if="monthEvents.length > 0" class="space-y-2">
                <NuxtLink 
                  v-for="item in monthEvents" 
                  :key="item.key" 
                  :to="item.url"
                  class="flex items-center gap-2.5 p-2.5 border rounded-xl transition-all"
                  :class="item.isPersonal
                    ? 'bg-sky-50/40 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/35 border-sky-500/20'
                    : 'bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/35 border-amber-500/15'"
                >
                  <span
                    class="w-8 h-8 rounded-lg font-extrabold text-xs flex items-center justify-center tabular-nums shrink-0"
                    :class="item.isPersonal
                      ? 'bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400'
                      : 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'"
                  >
                    {{ String(item.day).padStart(2, '0') }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100 leading-snug">{{ item.name }}</h4>
                    <div class="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5">
                      <span class="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{{ item.dateStr }}</span>
                      <span
                        v-if="item.isPersonal"
                        class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 shrink-0"
                      >
                        Cá nhân
                      </span>
                    </div>
                  </div>
                </NuxtLink>
              </div>
              <div v-else class="text-slate-400 dark:text-slate-500 text-xs text-center py-10 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                Không có ngày lễ hay sự kiện cá nhân nào trong tháng này.
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- Monthly Calendar Grid (Right 7 columns) -->
      <div class="lg:col-span-7 flex flex-col order-1 lg:order-2">
        <div class="flex-grow">
          <CalendarGrid 
            :active-date="activeDate" 
            :has-active-highlight="false"
            @change-view="handleGridChange"
            @select-date="handleSelectDate"
          />
        </div>
      </div>
    </div>
  </div>
</template>
