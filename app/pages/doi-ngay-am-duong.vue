<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { convertSolar2Lunar, convertLunar2Solar, getYearCanChi, THANG, getLunarDayInfo } from '~/utils/lunar'

const router = useRouter()

const isSolarToLunar = ref(true)

const todayState = useState('today-state', () => new Date())

// Solar Inputs
const solarDay = ref(todayState.value.getDate())
const solarMonth = ref(todayState.value.getMonth() + 1)
const solarYear = ref(todayState.value.getFullYear())

// Lunar Inputs
const lunarDay = ref(15)
const lunarMonth = ref(8)
const lunarYear = ref(todayState.value.getFullYear())
const lunarLeap = ref(false)

onMounted(() => {
  todayState.value = new Date()
  
  const today = new Date()
  solarDay.value = today.getDate()
  solarMonth.value = today.getMonth() + 1
  solarYear.value = today.getFullYear()
  lunarYear.value = today.getFullYear()
})

// Options arrays
const dayOptions = Array.from({ length: 31 }, (_, i) => i + 1)
const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)
const yearOptions = Array.from({ length: 101 }, (_, i) => 1970 + i) // 1970 to 2070

// Get resulting Solar Date from inputs
const targetSolarDate = computed(() => {
  if (isSolarToLunar.value) {
    const d = parseInt(solarDay.value, 10)
    const m = parseInt(solarMonth.value, 10)
    const y = parseInt(solarYear.value, 10)
    if (isNaN(d) || isNaN(m) || isNaN(y) || m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) {
      return null
    }
    const date = new Date(y, m - 1, d)
    if (isNaN(date.getTime()) || date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
      return null
    }
    return date
  } else {
    // Convert Lunar to Solar
    const d = parseInt(lunarDay.value, 10)
    const m = parseInt(lunarMonth.value, 10)
    const y = parseInt(lunarYear.value, 10)
    if (isNaN(d) || isNaN(m) || isNaN(y) || m < 1 || m > 12 || d < 1 || d > 30 || y < 1900 || y > 2100) {
      return null
    }
    const leapVal = lunarLeap.value ? 1 : 0
    const res = convertLunar2Solar(d, m, y, leapVal)
    if (res[0] === 0) return null
    return new Date(res[2], res[1] - 1, res[0])
  }
})

// Lunar Info for target date
const targetLunarInfo = computed(() => {
  if (!targetSolarDate.value) return null
  return getLunarDayInfo(targetSolarDate.value)
})

// Result computed
const conversionResult = computed(() => {
  if (!targetSolarDate.value || !targetLunarInfo.value) {
    return { success: false, msg: 'Ngày đã chọn không hợp lệ.' }
  }

  const info = targetLunarInfo.value
  
  if (isSolarToLunar.value) {
    return {
      success: true,
      inDay: solarDay.value,
      inMonth: solarMonth.value,
      inYear: solarYear.value,
      outDay: info.lunarDay,
      outMonth: info.lunarMonth,
      outYear: info.lunarYear,
      isLeap: info.isLeap,
      formattedDate: `${info.solarYear}-${String(info.solarMonth).padStart(2, '0')}-${String(info.solarDay).padStart(2, '0')}`
    }
  } else {
    return {
      success: true,
      inDay: lunarDay.value,
      inMonth: lunarMonth.value,
      inYear: lunarYear.value,
      isLeap: lunarLeap.value,
      outDay: info.solarDay,
      outMonth: info.solarMonth,
      outYear: info.solarYear,
      formattedDate: `${info.solarYear}-${String(info.solarMonth).padStart(2, '0')}-${String(info.solarDay).padStart(2, '0')}`
    }
  }
})

useSeoMeta({
  title: 'Đổi Ngày Âm Dương - Xem Lịch Hôm Nay',
  description: 'Công cụ chuyển đổi ngày dương lịch sang ngày âm lịch và ngược lại nhanh chóng, chính xác.'
})
</script>

<template>
  <div class="space-y-5 pt-0.5">
    <!-- Switch and Input panel layout (Left: Day Block col-span-5, Right: Converter col-span-7) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      
      <!-- Calendar Day Block (Left 5 columns) - Shifted to bottom on mobile -->
      <div class="lg:col-span-5 flex flex-col order-2 lg:order-1">
        <div class="flex-grow">
          <div v-if="targetLunarInfo" class="h-full">
            <CalendarBlock :info="targetLunarInfo" @go-today="router.push('/')" />
          </div>
          <div v-else class="glass-panel rounded-3xl p-5 border border-slate-200 dark:border-slate-800 border-dashed text-slate-500 dark:text-slate-400 text-center flex flex-col items-center justify-center h-full min-h-[320px]">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-10 h-10 mx-auto opacity-40 mb-1 text-slate-400">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <h3 class="font-bold text-slate-700 dark:text-slate-300 text-sm mb-1">Chưa có thông tin ngày</h3>
            <p class="text-xs max-w-[220px] leading-relaxed">
              Vui lòng nhập ngày tháng năm ở bảng bên cạnh để xem luận giải chi tiết.
            </p>
          </div>
        </div>
      </div>

      <!-- Input Panel / Conversion Tool (Right 7 columns) - Displayed first on mobile -->
      <div class="lg:col-span-7 flex flex-col order-1 lg:order-2">
        <div class="glass-panel rounded-2xl p-6 sm:p-7 shadow-lg border border-slate-200 dark:border-slate-800 h-full flex flex-col justify-between space-y-6">
          
          <!-- Header -->
          <div class="space-y-1.5">
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Công Cụ Đổi Ngày Âm Dương</h1>
            <p class="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">Chuyển đổi qua lại giữa lịch âm và lịch dương kèm thông tin chi tiết</p>
          </div>

          <!-- Mode Switcher (Full-width) -->
          <div class="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-1 w-full">
            <button 
              @click="isSolarToLunar = true"
              class="py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all"
              :class="isSolarToLunar ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            >
              Dương lịch → Âm lịch
            </button>
            <button 
              @click="isSolarToLunar = false"
              class="py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all"
              :class="!isSolarToLunar ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
            >
              Âm lịch → Dương lịch
            </button>
          </div>

          <!-- Input & Output -->
          <div class="space-y-5 flex-grow flex flex-col justify-center">
            <!-- Input Grid -->
            <div class="space-y-2.5">
              <span class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Nhập ngày {{ isSolarToLunar ? 'dương lịch' : 'âm lịch' }}
              </span>
              
              <div class="grid grid-cols-3 gap-3">
                <!-- Ngày đầu vào -->
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 dark:text-slate-400 font-medium block">Ngày</label>
                  <input 
                    v-if="isSolarToLunar"
                    v-model.number="solarDay" 
                    list="solar-days" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                  <input 
                    v-else
                    v-model.number="lunarDay" 
                    list="lunar-days" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                </div>

                <!-- Tháng đầu vào -->
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 dark:text-slate-400 font-medium block">Tháng</label>
                  <input 
                    v-if="isSolarToLunar"
                    v-model.number="solarMonth" 
                    list="solar-months" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                  <input 
                    v-else
                    v-model.number="lunarMonth" 
                    list="lunar-months" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                </div>

                <!-- Năm đầu vào -->
                <div class="space-y-1">
                  <label class="text-xs text-slate-500 dark:text-slate-400 font-medium block">Năm</label>
                  <input 
                    v-if="isSolarToLunar"
                    v-model.number="solarYear" 
                    list="solar-years" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                  <input 
                    v-else
                    v-model.number="lunarYear" 
                    list="lunar-years" 
                    class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base sm:text-lg font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all" 
                  />
                </div>
              </div>

              <!-- Leap Month Checkbox (Inline below inputs) -->
              <div v-if="!isSolarToLunar" class="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="lunar-leap-chk" 
                  v-model="lunarLeap" 
                  class="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <label for="lunar-leap-chk" class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 select-none cursor-pointer font-medium">
                  Tháng nhuận
                </label>
              </div>
            </div>

            <!-- Output Result Card -->
            <div class="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                  Kết quả {{ isSolarToLunar ? 'âm lịch' : 'dương lịch' }}
                </span>
                <span v-if="conversionResult.success && conversionResult.isLeap" class="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold px-2 py-0.5 rounded-md">
                  Tháng nhuận
                </span>
              </div>
              
              <div v-if="conversionResult.success && targetLunarInfo" class="space-y-2">
                <div class="grid grid-cols-3 gap-3 text-center">
                  <div class="bg-white/80 dark:bg-slate-900/70 rounded-xl py-2.5 px-2 border border-amber-200/50 dark:border-amber-800/30">
                    <span class="text-[11px] text-slate-500 dark:text-slate-400 block">Ngày</span>
                    <span class="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">{{ String(conversionResult.outDay).padStart(2, '0') }}</span>
                  </div>
                  <div class="bg-white/80 dark:bg-slate-900/70 rounded-xl py-2.5 px-2 border border-amber-200/50 dark:border-amber-800/30">
                    <span class="text-[11px] text-slate-500 dark:text-slate-400 block">Tháng</span>
                    <span class="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">{{ String(conversionResult.outMonth).padStart(2, '0') }}</span>
                  </div>
                  <div class="bg-white/80 dark:bg-slate-900/70 rounded-xl py-2.5 px-2 border border-amber-200/50 dark:border-amber-800/30">
                    <span class="text-[11px] text-slate-500 dark:text-slate-400 block">Năm</span>
                    <span class="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">{{ conversionResult.outYear }}</span>
                  </div>
                </div>
                <p class="text-xs text-slate-600 dark:text-slate-300 text-center pt-1 font-medium">
                  Ngày <strong class="text-slate-900 dark:text-slate-100">{{ targetLunarInfo.dayCanChi }}</strong> ·
                  Tháng <strong class="text-slate-900 dark:text-slate-100">{{ targetLunarInfo.monthCanChi }}</strong> ·
                  Năm <strong class="text-slate-900 dark:text-slate-100">{{ targetLunarInfo.yearCanChi }}</strong>
                </p>
              </div>
              <div v-else class="text-rose-600 dark:text-rose-400 text-sm font-semibold py-2">
                {{ conversionResult.msg }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Detailed Interpretation Section -->
    <div v-if="targetLunarInfo && conversionResult.success" class="glass-panel rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
      <div>
        <h3 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Luận giải ngày đã chuyển đổi ({{ targetLunarInfo.solarDay }}/{{ targetLunarInfo.solarMonth }}/{{ targetLunarInfo.solarYear }})
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Thông tin lịch pháp & phong thủy tham khảo</p>
      </div>

      <div class="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          Đây là ngày <strong>{{ targetLunarInfo.solarDay }} tháng {{ targetLunarInfo.solarMonth }} năm {{ targetLunarInfo.solarYear }}</strong> dương lịch, 
          tức ngày <strong>{{ targetLunarInfo.lunarDay }} tháng {{ targetLunarInfo.lunarMonth }}</strong> âm lịch, 
          thuộc ngày <strong>{{ targetLunarInfo.dayCanChi }}</strong>, tháng <strong>{{ targetLunarInfo.monthCanChi }}</strong>, năm <strong>{{ targetLunarInfo.yearCanChi }}</strong>. 
          Đây cũng là ngày <strong>{{ targetLunarInfo.dayType.toLowerCase() }}</strong>, 
          <span v-if="targetLunarInfo.isHoangDao">quý bản mệnh nên ưu tiên tiến hành các công việc quan trọng như khởi công, động thổ, ký kết hay cưới hỏi để thu hút cát khí tốt lành.</span>
          <span v-else-if="targetLunarInfo.isHacDao">quý bản mệnh nên hạn chế thực hiện các giao dịch lớn, khai trương hay các việc đại sự để phòng tránh trắc trở phát sinh.</span>
          <span v-else>quý bản mệnh có thể tiến hành các công việc thường nhật và giao dịch nhỏ một cách bình hòa và suôn sẻ.</span>
        </p>

        <p v-if="targetLunarInfo.holidayParagraph" class="bg-rose-50 dark:bg-rose-950/30 border-l-4 border-rose-500 p-3 rounded-r-xl text-rose-800 dark:text-rose-300 font-medium">
          {{ targetLunarInfo.holidayParagraph }}
        </p>

        <p>
          {{ targetLunarInfo.tietKhiParagraph }}
        </p>
        
        <p>
          Giờ hoàng đạo trong ngày này bao gồm: 
          <strong class="text-amber-700 dark:text-amber-400">
            {{ targetLunarInfo.hoangDaoList.map(h => `${h.chiName} (${h.range})`).join(', ') }}
          </strong>. 
          Quý bản mệnh chú ý lựa chọn để mọi công việc hanh thông và viên mãn.
        </p>
      </div>
    </div>
  </div>
</template>