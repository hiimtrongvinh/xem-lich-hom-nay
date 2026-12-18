<script setup>
import { ref, computed, watch, onMounted } from 'vue'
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
const solarDayOptions = computed(() => {
  const daysInMonth = new Date(solarYear.value, solarMonth.value, 0).getDate()
  return Array.from({ length: daysInMonth }, (_, i) => i + 1)
})
const lunarDayOptions = Array.from({ length: 30 }, (_, i) => i + 1)
const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)
const yearOptions = Array.from({ length: 101 }, (_, i) => 1970 + i) // 1970 to 2070

watch([solarMonth, solarYear], ([newM, newY]) => {
  const maxDays = new Date(newY, newM, 0).getDate()
  if (solarDay.value > maxDays) {
    solarDay.value = maxDays
  }
})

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
        <div class="glass-panel rounded-2xl p-6 sm:p-8 shadow-lg border border-slate-200 dark:border-slate-800 h-full flex flex-col justify-center">
          <div class="max-w-lg mx-auto w-full space-y-7">
            <!-- Header -->
            <div class="space-y-1.5">
              <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Công Cụ Đổi Ngày Âm Dương</h1>
              <p class="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">Chuyển đổi qua lại giữa lịch âm và lịch dương kèm thông tin chi tiết</p>
            </div>

            <!-- Mode Switcher -->
            <div class="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-1 w-full">
              <button 
                @click="isSolarToLunar = true"
                class="py-2.5 px-3 rounded-lg text-sm sm:text-[15px] font-bold transition-all"
                :class="isSolarToLunar ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              >
                Dương lịch → Âm lịch
              </button>
              <button 
                @click="isSolarToLunar = false"
                class="py-2.5 px-3 rounded-lg text-sm sm:text-[15px] font-bold transition-all"
                :class="!isSolarToLunar ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              >
                Âm lịch → Dương lịch
              </button>
            </div>

            <!-- Input & Output -->
            <div class="space-y-8 pt-1">
            <!-- Input Section -->
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-4">
                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Nhập ngày {{ isSolarToLunar ? 'dương lịch' : 'âm lịch' }}
                </h2>
                <label v-if="!isSolarToLunar" for="lunar-leap-chk" class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 select-none cursor-pointer font-medium">
                  <input 
                    type="checkbox" 
                    id="lunar-leap-chk" 
                    v-model="lunarLeap" 
                    class="sr-only"
                  />
                  <span
                    class="w-5 h-5 rounded-md border flex items-center justify-center transition-all"
                    :class="lunarLeap ? 'bg-amber-500 border-amber-500 text-white shadow-sm' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'"
                  >
                    <svg v-if="lunarLeap" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-3.5 h-3.5">
                      <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
                    </svg>
                  </span>
                  <span>Tháng nhuận</span>
                </label>
              </div>
              
              <div class="flex flex-wrap items-center gap-x-5 sm:gap-x-8 gap-y-3">
                <!-- Ngày đầu vào -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Ngày</span>
                  <select 
                    v-if="isSolarToLunar"
                    v-model.number="solarDay" 
                    class="custom-select w-20 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="d in solarDayOptions" :key="d" :value="d">{{ String(d).padStart(2, '0') }}</option>
                  </select>
                  <select 
                    v-else
                    v-model.number="lunarDay" 
                    class="custom-select w-20 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="d in lunarDayOptions" :key="d" :value="d">{{ String(d).padStart(2, '0') }}</option>
                  </select>
                </div>

                <!-- Tháng đầu vào -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Tháng</span>
                  <select 
                    v-if="isSolarToLunar"
                    v-model.number="solarMonth" 
                    class="custom-select w-20 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="m in monthOptions" :key="m" :value="m">{{ String(m).padStart(2, '0') }}</option>
                  </select>
                  <select 
                    v-else
                    v-model.number="lunarMonth" 
                    class="custom-select w-20 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="m in monthOptions" :key="m" :value="m">{{ String(m).padStart(2, '0') }}</option>
                  </select>
                </div>

                <!-- Năm đầu vào -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Năm</span>
                  <select 
                    v-if="isSolarToLunar"
                    v-model.number="solarYear" 
                    class="custom-select w-24 sm:w-28 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
                  </select>
                  <select 
                    v-else
                    v-model.number="lunarYear" 
                    class="custom-select w-24 sm:w-28 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl px-2.5 py-2 text-base font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
                  >
                    <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Output Section (Unified style matching Input) -->
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-3">
                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Kết quả {{ isSolarToLunar ? 'âm lịch' : 'dương lịch' }}
                </h2>
                <span v-if="conversionResult.success && conversionResult.isLeap" class="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold px-2.5 py-1 rounded-lg">
                  Tháng nhuận
                </span>
              </div>
              
              <div v-if="conversionResult.success" class="flex flex-wrap items-center gap-x-5 sm:gap-x-8 gap-y-3">
                <!-- Ngày đầu ra -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Ngày</span>
                  <div class="w-20 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                    {{ String(conversionResult.outDay).padStart(2, '0') }}
                  </div>
                </div>

                <!-- Tháng đầu ra -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Tháng</span>
                  <div class="w-20 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                    {{ String(conversionResult.outMonth).padStart(2, '0') }}
                  </div>
                </div>

                <!-- Năm đầu ra -->
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <span class="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-medium shrink-0">Năm</span>
                  <div class="w-24 sm:w-28 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl px-2.5 py-2 text-base font-extrabold text-center text-amber-600 dark:text-amber-400 tabular-nums select-all">
                    {{ conversionResult.outYear }}
                  </div>
                </div>
              </div>
              <div v-else class="text-rose-600 dark:text-rose-400 text-sm font-semibold py-1">
                {{ conversionResult.msg }}
              </div>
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