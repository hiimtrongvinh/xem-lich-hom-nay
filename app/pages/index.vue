<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getLunarDayInfo, convertLunar2Solar, convertSolar2Lunar, getLunarMonthDays, getDaysInLunarMonth12, solarHolidays, lunarHolidays } from '~/utils/lunar'

const router = useRouter()

// Use useState to share initial render dates between server and client
const activeDate = useState('active-date', () => new Date())
const todayState = useState('today-state', () => new Date())

// Get Lunar Info for the active date
const activeLunarInfo = computed(() => {
  return getLunarDayInfo(activeDate.value)
})

// Handle date selection from Grid
function handleSelectDate(date) {
  const today = new Date()
  const isSelectedToday = date.getDate() === today.getDate() &&
                         date.getMonth() === today.getMonth() &&
                         date.getFullYear() === today.getFullYear()
                         
  if (isSelectedToday) {
    activeDate.value = date
  } else {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    router.push(`/ngay/${y}-${m}-${d}`)
  }
}

function selectToday() {
  activeDate.value = new Date()
}

// ================= COMPACT CONVERTER WIDGET DATA =================
const isSolarToLunar = ref(true)
const convDay = ref(todayState.value.getDate())
const convMonth = ref(todayState.value.getMonth() + 1)
const convYear = ref(todayState.value.getFullYear())

function syncQuickConvToToday(solarMode) {
  const today = new Date()
  if (solarMode) {
    convDay.value = today.getDate()
    convMonth.value = today.getMonth() + 1
    convYear.value = today.getFullYear()
  } else {
    const [ld, lm, ly] = convertSolar2Lunar(
      today.getDate(),
      today.getMonth() + 1,
      today.getFullYear()
    )
    convDay.value = ld
    convMonth.value = lm
    convYear.value = ly
  }
}

onMounted(() => {
  activeDate.value = new Date()
  todayState.value = new Date()
  syncQuickConvToToday(isSolarToLunar.value)
})

watch(isSolarToLunar, (newMode) => {
  syncQuickConvToToday(newMode)
})

const convLunarMonthDays = computed(() => {
  if (isSolarToLunar.value) return 0
  return getLunarMonthDays(convMonth.value, convYear.value, 0)
})

const convDayOptions = computed(() => {
  if (isSolarToLunar.value) {
    const daysInMonth = new Date(convYear.value, convMonth.value, 0).getDate()
    return Array.from({ length: daysInMonth }, (_, i) => ({
      label: String(i + 1).padStart(2, '0'),
      value: i + 1
    }))
  }
  const isShort = convLunarMonthDays.value === 29
  return Array.from({ length: 30 }, (_, i) => ({
    label: String(i + 1).padStart(2, '0'),
    value: i + 1,
    disabled: isShort && i + 1 === 30
  }))
})
const monthOptions = Array.from({ length: 12 }, (_, i) => ({
  label: String(i + 1).padStart(2, '0'),
  value: i + 1
}))
const yearOptions = Array.from({ length: 101 }, (_, i) => 1970 + i)

watch([convMonth, convYear, isSolarToLunar], ([newM, newY, solarMode]) => {
  const maxDays = solarMode
    ? new Date(newY, newM, 0).getDate()
    : (convLunarMonthDays.value === 29 ? 29 : 30)
  if (convDay.value > maxDays) {
    convDay.value = maxDays
  }
})

// Calculate result instantly using reactive computed properties
const convResult = computed(() => {
  const d = parseInt(convDay.value, 10)
  const m = parseInt(convMonth.value, 10)
  const y = parseInt(convYear.value, 10)

  if (isSolarToLunar.value) {
    if (isNaN(d) || isNaN(m) || isNaN(y) || m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) {
      return { success: false, msg: 'Ngày dương không hợp lệ' }
    }
    const checkDate = new Date(y, m - 1, d)
    if (checkDate.getFullYear() !== y || checkDate.getMonth() !== m - 1 || checkDate.getDate() !== d) {
      return { success: false, msg: 'Ngày dương không tồn tại' }
    }
    try {
      const res = convertSolar2Lunar(d, m, y)
      const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      return {
        success: true,
        outDay: res[0],
        outMonth: res[1],
        outYear: res[2],
        isLeap: res[3] === 1,
        url: `/ngay/${formattedDate}`
      }
    } catch (e) {
      return { success: false, msg: 'Ngày dương không hợp lệ' }
    }
  } else {
    if (isNaN(d) || isNaN(m) || isNaN(y) || m < 1 || m > 12 || d < 1 || d > 30 || y < 1900 || y > 2100) {
      return { success: false, msg: 'Ngày âm không hợp lệ' }
    }
    try {
      const res = convertLunar2Solar(d, m, y, 0)
      if (res[0] === 0) return { success: false, msg: 'Ngày âm không tồn tại.' }
      const formattedDate = `${res[2]}-${String(res[1]).padStart(2, '0')}-${String(res[0]).padStart(2, '0')}`
      return {
        success: true,
        outDay: res[0],
        outMonth: res[1],
        outYear: res[2],
        isLeap: false,
        url: `/ngay/${formattedDate}`
      }
    } catch (e) {
      return { success: false, msg: 'Ngày âm không hợp lệ' }
    }
  }
})

// ================= COUNTDOWN DATA =================
const { getUpcomingPersonalEvents, addEvent, updateEvent, deleteEvent } = usePersonalEvents()
const isEventModalOpen = ref(false)
const editingPersonalEvent = ref(null)

function openAddEventModal() {
  editingPersonalEvent.value = null
  isEventModalOpen.value = true
}

function openEditEventModal(evt) {
  editingPersonalEvent.value = evt
  isEventModalOpen.value = true
}

function handleSavePersonalEvent(payload) {
  if (editingPersonalEvent.value) {
    updateEvent(editingPersonalEvent.value.id, payload)
  } else {
    addEvent(payload)
  }
}

const countdowns = computed(() => {
  const today = activeDate.value
  const currentYear = today.getFullYear()
  
  const results = []

  // Add Lunar countdowns
  lunarHolidays.forEach(evt => {
    let solarDate = getSolarDateForLunar(evt.day, evt.month, currentYear)
    if (solarDate < today) {
      solarDate = getSolarDateForLunar(evt.day, evt.month, currentYear + 1)
    }
    const timeDiff = solarDate.getTime() - today.getTime()
    const daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24))
    const y = solarDate.getFullYear()
    const m = String(solarDate.getMonth() + 1).padStart(2, '0')
    const d = String(solarDate.getDate()).padStart(2, '0')
    results.push({
      id: `lunar-${evt.name}`,
      name: evt.name,
      isPersonal: false,
      daysLeft,
      solarStr: `${solarDate.getDate()}/${solarDate.getMonth() + 1}/${y}`,
      url: `/ngay/${y}-${m}-${d}`
    })
  })

  // Add Giao thừa countdown (last day of lunar month 12: 29th or 30th depending on year)
  let giaoThuaYear = currentYear - 1
  let giaoThuaDate = getSolarDateForLunar(getDaysInLunarMonth12(giaoThuaYear), 12, giaoThuaYear)
  if (giaoThuaDate < today) {
    giaoThuaYear = currentYear
    giaoThuaDate = getSolarDateForLunar(getDaysInLunarMonth12(giaoThuaYear), 12, giaoThuaYear)
  }
  {
    const timeDiff = giaoThuaDate.getTime() - today.getTime()
    const daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24))
    const y = giaoThuaDate.getFullYear()
    const m = String(giaoThuaDate.getMonth() + 1).padStart(2, '0')
    const d = String(giaoThuaDate.getDate()).padStart(2, '0')
    results.push({
      id: 'lunar-Giao thừa',
      name: 'Giao thừa',
      isPersonal: false,
      daysLeft,
      solarStr: `${giaoThuaDate.getDate()}/${giaoThuaDate.getMonth() + 1}/${y}`,
      url: `/ngay/${y}-${m}-${d}`
    })
  }

  // Add Solar countdowns
  solarHolidays.forEach(evt => {
    let solarDate = new Date(currentYear, evt.month - 1, evt.day)
    if (solarDate < today) {
      solarDate = new Date(currentYear + 1, evt.month - 1, evt.day)
    }
    const timeDiff = solarDate.getTime() - today.getTime()
    const daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24))
    const y = solarDate.getFullYear()
    const m = String(solarDate.getMonth() + 1).padStart(2, '0')
    const d = String(solarDate.getDate()).padStart(2, '0')
    results.push({
      id: `solar-${evt.name}`,
      name: evt.name,
      isPersonal: false,
      daysLeft,
      solarStr: `${solarDate.getDate()}/${solarDate.getMonth() + 1}/${y}`,
      url: `/ngay/${y}-${m}-${d}`
    })
  })

  const personal = getUpcomingPersonalEvents(today)
  const merged = [...personal, ...results].sort((a, b) => a.daysLeft - b.daysLeft)
  return merged.slice(0, 4)
})

function scrollToTop() {
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function getSolarDateForLunar(lDay, lMonth, sYear) {
  const solar = convertLunar2Solar(lDay, lMonth, sYear, 0)
  return new Date(solar[2], solar[1] - 1, solar[0])
}

useSeoMeta({
  title: 'Xem lịch hôm nay - Lịch Âm Dương Vạn Niên',
  description: 'Tra cứu lịch âm dương hôm nay chính xác nhất, xem ngày hoàng đạo, giờ tốt lành phong thủy và chuyển đổi ngày âm dương nhanh.'
})
</script>

<template>
  <div class="space-y-10">
    <!-- SECTION 1: Hero Section (Block Lịch + Lưới Lịch Tháng) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-2">
      <!-- Calendar Day Block (Left 5 columns) -->
      <div class="lg:col-span-5 flex flex-col">
        <div class="flex-grow">
          <CalendarBlock :info="activeLunarInfo" @go-today="selectToday" />
        </div>
      </div>

      <!-- Calendar Month Grid (Right 7 columns) -->
      <div class="lg:col-span-7 flex flex-col">
        <div class="flex-grow">
          <CalendarGrid 
            :active-date="activeDate" 
            @select-date="handleSelectDate" 
          />
        </div>
      </div>
    </div>

    <!-- SECTION 2: Thông tin luận giải chi tiết -->
    <div class="glass-panel rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-5">
      <div>
        <h3 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Thông tin chi tiết ngày {{ activeLunarInfo.solarDay }}/{{ activeLunarInfo.solarMonth }}/{{ activeLunarInfo.solarYear }}
        </h3>
      </div>

      <div class="space-y-4 text-[13.5px] sm:text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          Đây là ngày <strong>{{ activeLunarInfo.solarDay }} tháng {{ activeLunarInfo.solarMonth }} năm {{ activeLunarInfo.solarYear }}</strong> dương lịch, 
          tức ngày <strong>{{ activeLunarInfo.lunarDay }} {{ activeLunarInfo.monthName.replace(/^Tháng/, 'tháng') }}</strong> âm lịch, 
          thuộc ngày <strong>{{ activeLunarInfo.dayCanChi }}</strong>, tháng <strong>{{ activeLunarInfo.monthCanChi }}</strong>, năm <strong>{{ activeLunarInfo.yearCanChi }}</strong>. 
          Đây cũng là ngày <strong>{{ activeLunarInfo.dayType.toLowerCase() }}</strong>, 
          <span v-if="activeLunarInfo.isHoangDao">quý bản mệnh nên ưu tiên tiến hành các công việc quan trọng như khởi công, động thổ, ký kết hay cưới hỏi để thu hút cát khí tốt lành.</span>
          <span v-else-if="activeLunarInfo.isHacDao">quý bản mệnh nên hạn chế thực hiện các giao dịch lớn, khai trương hay các việc đại sự để phòng tránh trắc trở phát sinh.</span>
          <span v-else>quý bản mệnh có thể tiến hành các công việc thường nhật và giao dịch nhỏ một cách bình hòa và suôn sẻ.</span>
        </p>

        <p v-if="activeLunarInfo.holidayParagraph" class="bg-rose-50 dark:bg-rose-950/30 border-l-4 border-rose-500 p-3.5 rounded-r-xl text-rose-800 dark:text-rose-300 font-medium">
          {{ activeLunarInfo.holidayParagraph }}
        </p>

        <p>
          {{ activeLunarInfo.tietKhiParagraph }}
        </p>
        
        <p>
          Giờ hoàng đạo trong ngày này bao gồm: 
          <strong class="text-amber-700 dark:text-amber-400">
            {{ activeLunarInfo.hoangDaoList.map(h => `${h.chiName} (${h.range})`).join(', ') }}
          </strong>. 
          Quý bản mệnh chú ý lựa chọn để mọi công việc hanh thông và viên mãn.
        </p>
      </div>
    </div>

    <!-- SECTION 3: Widget đổi ngày âm dương nhanh -->
    <div class="glass-panel rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-6">
      
      <!-- HÀNG TRÊN: [Tiêu đề ... Loại lịch 1] | [⇄] | [Loại lịch 2 ... Chi tiết] -->
      <div class="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-4 lg:gap-6">
        <div class="flex items-center justify-between gap-4">
          <h3 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Đổi ngày âm dương nhanh
          </h3>
          <div class="hidden lg:flex items-center gap-2.5">
            <span
              v-if="!isSolarToLunar && convLunarMonthDays === 29"
              class="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Tháng thiếu (29 ngày)
            </span>
            <span class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {{ isSolarToLunar ? 'Dương lịch' : 'Âm lịch' }}
            </span>
          </div>
        </div>

        <!-- Mobile/Tablet 2-way switcher -->
        <div class="flex lg:hidden items-center justify-center gap-3">
          <span class="text-base font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap text-right min-w-[84px]">
            {{ isSolarToLunar ? 'Dương lịch' : 'Âm lịch' }}
          </span>
          <button
            type="button"
            @click="isSolarToLunar = !isSolarToLunar"
            title="Đảo chiều chuyển đổi"
            class="w-9 h-9 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
            </svg>
          </button>
          <span class="text-base font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap text-left min-w-[84px]">
            {{ isSolarToLunar ? 'Âm lịch' : 'Dương lịch' }}
          </span>
        </div>

        <!-- Desktop: Nút đảo chiều cố định chính giữa -->
        <button
          type="button"
          @click="isSolarToLunar = !isSolarToLunar"
          title="Đảo chiều chuyển đổi"
          class="hidden lg:flex w-9 h-9 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 border border-amber-500/30 items-center justify-center transition-all hover:scale-105 active:scale-95 shrink-0 justify-self-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
          </svg>
        </button>

        <!-- Phải: Loại lịch 2 (thẳng mép trái với Kết quả:) + Nút Chi tiết (chỉ hiện trên desktop) -->
        <div class="hidden lg:flex items-center justify-between gap-4">
          <div class="flex items-center gap-2.5">
            <span class="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
              {{ isSolarToLunar ? 'Âm lịch' : 'Dương lịch' }}
            </span>
            <span
              v-if="convResult.success && convResult.isLeap"
              class="text-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold px-2.5 py-0.5 rounded-lg whitespace-nowrap"
            >
              Tháng nhuận
            </span>
          </div>
          <NuxtLink 
            v-if="convResult.success"
            :to="convResult.url" 
            class="inline-flex items-center justify-center bg-amber-500 hover:bg-amber-600 text-slate-950 hover:text-slate-950 font-bold px-5 py-2 rounded-xl text-sm transition-all shadow-md shadow-amber-500/10 ml-auto"
          >
            Chi tiết
          </NuxtLink>
        </div>
      </div>

      <!-- HÀNG DƯỚI: Input (trái) | Mũi tên mờ (chính giữa) | Output (phải) -->
      <div class="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-5 lg:gap-6">
        
        <!-- Cột 1: Chọn ngày -->
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-center lg:justify-between gap-2 sm:gap-x-4 sm:gap-y-2.5 w-full">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm sm:text-base font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Chọn ngày:
            </span>
            <span
              v-if="!isSolarToLunar && convLunarMonthDays === 29"
              class="lg:hidden text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Tháng thiếu (29 ngày)
            </span>
          </div>
          <div class="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-4 sm:gap-y-2.5 w-full sm:w-auto">
            <!-- Ngày -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Ngày</span>
              <CustomSelect
                v-model="convDay"
                :options="convDayOptions"
                class="w-full sm:w-auto"
                button-class="w-full sm:w-[74px] px-2.5 py-2 text-base font-bold"
              />
            </div>
            <!-- Tháng -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Tháng</span>
              <CustomSelect
                v-model="convMonth"
                :options="monthOptions"
                class="w-full sm:w-auto"
                button-class="w-full sm:w-[74px] px-2.5 py-2 text-base font-bold"
              />
            </div>
            <!-- Năm -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Năm</span>
              <CustomSelect
                v-model="convYear"
                :options="yearOptions"
                class="w-full sm:w-auto"
                button-class="w-full sm:w-24 px-2.5 py-2 text-base font-bold"
              />
            </div>
          </div>
        </div>

        <!-- Mũi tên mờ ở chính giữa (thẳng hàng dọc với nút ⇄ ở trên) -->
        <div class="hidden lg:flex items-center justify-center text-slate-300 dark:text-slate-700 w-9">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </div>

        <!-- Cột 2: Kết quả -->
        <div v-if="convResult.success" class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-center lg:justify-between gap-2 sm:gap-x-4 sm:gap-y-2.5 w-full">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm sm:text-base font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
              Kết quả:
            </span>
            <span v-if="convResult.isLeap" class="lg:hidden text-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold px-2.5 py-0.5 rounded-lg whitespace-nowrap">
              Tháng nhuận
            </span>
          </div>
          <div class="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-4 sm:gap-y-2.5 w-full sm:w-auto">
            <!-- Ngày -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Ngày</span>
              <div class="w-full sm:w-[74px] bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                {{ String(convResult.outDay).padStart(2, '0') }}
              </div>
            </div>
            <!-- Tháng -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Tháng</span>
              <div class="w-full sm:w-[74px] bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                {{ String(convResult.outMonth).padStart(2, '0') }}
              </div>
            </div>
            <!-- Năm -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span class="text-xs sm:text-base text-slate-600 dark:text-slate-300 font-medium">Năm</span>
              <div class="w-full sm:w-24 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                {{ convResult.outYear }}
              </div>
            </div>
          </div>
        </div>
        <div v-else class="text-sm font-bold text-rose-500 text-center lg:text-right py-2">
          {{ convResult.msg }}
        </div>
      </div>

      <!-- Mobile/Tablet: Nút Chi tiết ở dưới cùng -->
      <div v-if="convResult.success" class="lg:hidden">
        <NuxtLink 
          :to="convResult.url" 
          class="inline-flex items-center justify-center w-full bg-amber-500 hover:bg-amber-600 text-slate-950 hover:text-slate-950 font-bold px-5 py-2.5 rounded-xl text-sm transition-all shadow-md shadow-amber-500/10"
        >
          Chi tiết
        </NuxtLink>
      </div>
    </div>

    <!-- SECTION 4: Đếm ngược các sự kiện tiếp theo -->
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Sự kiện sắp tới
        </h3>
        <button
          type="button"
          @click="openAddEventModal"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-400 border border-sky-500/25 transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Thêm sự kiện
        </button>
      </div>
      
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        <NuxtLink 
          v-for="evt in countdowns" 
          :key="evt.id" 
          :to="evt.url"
          @click="scrollToTop"
          class="glass-panel glass-panel-hover rounded-2xl p-3.5 sm:p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between min-h-[120px] sm:min-h-[144px] cursor-pointer group"
        >
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-1.5">
              <span class="text-xs text-slate-500 dark:text-slate-400 truncate">
                {{ evt.solarStr }}
              </span>
              <span v-if="evt.isPersonal" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 shrink-0">
                Cá nhân
              </span>
            </div>
            <h4 class="font-bold text-[13px] sm:text-[15px] text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug sm:line-clamp-2">
              {{ evt.name }}
            </h4>
          </div>
          <div class="mt-3 sm:mt-4 flex items-baseline justify-between gap-2">
            <div class="flex items-baseline gap-1.5 text-slate-600 dark:text-slate-400 text-xs sm:text-sm font-medium">
              <template v-if="evt.daysLeft === 0">
                <span class="text-base sm:text-lg font-extrabold text-sky-600 dark:text-sky-400">Hôm nay</span>
              </template>
              <template v-else>
                <span>Còn</span>
                <span class="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-500 leading-none tabular-nums">{{ evt.daysLeft }}</span>
                <span>ngày</span>
              </template>
            </div>
            <button
              v-if="evt.isPersonal"
              type="button"
              title="Chỉnh sửa sự kiện"
              @click.prevent.stop="openEditEventModal(evt.rawEvent)"
              class="w-6 h-6 rounded-lg text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-500/10 flex items-center justify-center transition-colors shrink-0 self-end"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-3.5 h-3.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </button>
          </div>
        </NuxtLink>
      </div>
    </div>

    <EventModal
      v-model="isEventModalOpen"
      :edit-event="editingPersonalEvent"
      @save="handleSavePersonalEvent"
      @delete="deleteEvent"
    />
  </div>
</template>