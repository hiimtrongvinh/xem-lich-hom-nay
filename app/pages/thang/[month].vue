<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getLunarDayInfo, solarHolidays, lunarHolidays } from '~/utils/lunar'

const route = useRoute()
const router = useRouter()

const todayState = useState('today-state', () => new Date())
const activeTab = ref('good')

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

// Find holidays in current month
const holidaysInMonth = computed(() => {
  const currentMonthHolidays = []
  const { year, month } = monthData.value

  solarHolidays.forEach(h => {
    if (h.month === month) {
      const dayInfo = daysInMonth.value.find(d => d.solarDay === h.day)
      const dd = String(h.day).padStart(2, '0')
      const mm = String(h.month).padStart(2, '0')
      currentMonthHolidays.push({
        day: h.day,
        name: h.name,
        type: 'solar',
        url: `/ngay/${year}-${mm}-${dd}`,
        dateStr: `${dayInfo ? dayInfo.dayOfWeek + ' ' : ''}ngày ${dd}/${mm}`
      })
    }
  })

  daysInMonth.value.forEach(day => {
    lunarHolidays.forEach(h => {
      if (day.lunarDay === h.day && day.lunarMonth === h.month && !day.isLeap) {
        const sDd = String(day.solarDay).padStart(2, '0')
        const sMm = String(day.solarMonth).padStart(2, '0')
        const lDd = String(day.lunarDay).padStart(2, '0')
        const lMm = String(day.lunarMonth).padStart(2, '0')
        currentMonthHolidays.push({
          day: day.solarDay,
          name: h.name,
          type: 'lunar',
          url: `/ngay/${day.solarYear}-${sMm}-${sDd}`,
          dateStr: `${day.dayOfWeek} ngày ${sDd}/${sMm} tức ngày ${lDd}/${lMm} âm lịch`
        })
      }
    })
  })

  return currentMonthHolidays.sort((a, b) => a.day - b.day)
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
          <div class="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 mb-4 text-xs font-bold w-full shrink-0">
            <button 
              @click="activeTab = 'good'"
              class="flex-1 py-2 rounded-lg transition-all"
              :class="activeTab === 'good' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            >
              Ngày Tốt
            </button>
            <button 
              @click="activeTab = 'bad'"
              class="flex-1 py-2 rounded-lg transition-all"
              :class="activeTab === 'bad' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            >
              Ngày Xấu
            </button>
            <button 
              @click="activeTab = 'holiday'"
              class="flex-1 py-2 rounded-lg transition-all"
              :class="activeTab === 'holiday' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            >
              Ngày Lễ ({{ holidaysInMonth.length }})
            </button>
          </div>

          <!-- Tabs Body (Uses flex-grow and overflow-y-auto to avoid page scroll) -->
          <div class="flex-grow lg:overflow-hidden lg:relative lg:min-h-[280px]">
            
            <!-- Ngày Hoàng Đạo Tab -->
            <div v-show="activeTab === 'good'" class="lg:absolute lg:inset-0 lg:overflow-y-auto pr-1 space-y-3">
              <p class="text-[11.5px] text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-500/10 leading-relaxed shrink-0">
                <strong>Ngày Hoàng Đạo:</strong> Là ngày cát lành có sao tốt hộ trì, thích hợp tiến hành đại sự như cưới hỏi, khởi công, khai trương để thuận lợi cát tường.
              </p>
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
            <div v-show="activeTab === 'bad'" class="lg:absolute lg:inset-0 lg:overflow-y-auto pr-1 space-y-3">
              <p class="text-[11.5px] text-rose-800 dark:text-rose-300 bg-rose-50/80 dark:bg-rose-950/20 p-2.5 rounded-xl border border-rose-500/10 leading-relaxed shrink-0">
                <strong>Ngày Hắc Đạo:</strong> Là ngày chịu sự chi phối của hung tinh. Tránh khởi sự các công việc quan trọng, chỉ nên làm việc thường nhật để tránh trắc trở.
              </p>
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

            <!-- Ngày Lễ Tab -->
            <div v-show="activeTab === 'holiday'" class="lg:absolute lg:inset-0 lg:overflow-y-auto pr-1 space-y-3">
              <div v-if="holidaysInMonth.length > 0" class="space-y-2">
                <NuxtLink 
                  v-for="h in holidaysInMonth" 
                  :key="h.name" 
                  :to="h.url"
                  class="flex items-center gap-2.5 p-2.5 bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/35 border border-amber-500/15 rounded-xl transition-all"
                >
                  <span class="w-8 h-8 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 font-extrabold text-xs flex items-center justify-center tabular-nums shrink-0">
                    {{ String(h.day).padStart(2, '0') }}
                  </span>
                  <div class="min-w-0">
                    <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100 leading-snug">{{ h.name }}</h4>
                    <span class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-snug">{{ h.dateStr }}</span>
                  </div>
                </NuxtLink>
              </div>
              <div v-else class="text-slate-400 dark:text-slate-500 text-xs text-center py-10 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                Không có sự kiện lớn nào được liệt kê trong tháng này.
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
