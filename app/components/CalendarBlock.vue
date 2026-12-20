<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  info: {
    type: Object,
    required: true
  }
})

defineEmits(['go-today'])

const todayState = useState('today-state', () => new Date())
const { getEventsForDate, addEvent, updateEvent, deleteEvent } = usePersonalEvents()

const isDateToday = computed(() => {
  return props.info.solarDay === todayState.value.getDate() &&
         props.info.solarMonth === todayState.value.getMonth() + 1 &&
         props.info.solarYear === todayState.value.getFullYear()
})

const currentBlockDate = computed(() => {
  return new Date(props.info.solarYear, props.info.solarMonth - 1, props.info.solarDay)
})

const dayPersonalEvents = computed(() => {
  return getEventsForDate(currentBlockDate.value)
})

const isModalOpen = ref(false)
const editingEvent = ref(null)

function openAddForThisDay() {
  editingEvent.value = null
  isModalOpen.value = true
}

function openEditForThisDay(evt) {
  editingEvent.value = evt
  isModalOpen.value = true
}

function handleSaveEvent(payload) {
  if (editingEvent.value) {
    updateEvent(editingEvent.value.id, payload)
  } else {
    addEvent(payload)
  }
}
</script>

<template>
  <div class="glass-panel rounded-3xl p-8 flex flex-col justify-between shadow-lg relative overflow-hidden h-full border border-slate-200 dark:border-slate-800">
    <!-- Decorative background glow -->
    <div class="absolute -right-20 -top-20 w-48 h-48 rounded-full bg-amber-500/5 blur-3xl pointer-events-none"></div>
    <div class="absolute -left-20 -bottom-20 w-48 h-48 rounded-full bg-red-500/5 blur-3xl pointer-events-none"></div>

    <div class="space-y-4 z-10 relative">
      <!-- 1. Dương lịch: Thứ, ngày, tháng, năm, nhãn Hôm nay/nút Về hôm nay -->
      <div class="text-center pb-5 border-b border-slate-200 dark:border-slate-700 relative">
        <!-- Corner Label/Button -->
        <div class="absolute top-0 right-0">
          <span 
            v-if="isDateToday" 
            class="text-[11.5px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-lg border border-emerald-500/25 select-none"
          >
            Hôm nay
          </span>
          <button 
            v-else 
            @click="$emit('go-today')" 
            class="text-[11.5px] bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 font-bold px-2.5 py-1 rounded-lg border border-amber-500/25 transition-all flex items-center gap-1 shadow-sm"
          >
            ← Về hôm nay
          </button>
        </div>

        <span class="text-[13px] font-bold tracking-wider text-amber-600 uppercase block mt-1.5">{{ info.dayOfWeek }}</span>
        <div class="text-7xl font-extrabold my-2 tracking-tighter bg-gradient-to-b from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
          {{ info.solarDay }}
        </div>
        <div class="text-slate-500 dark:text-slate-400 font-medium text-sm">
          Tháng {{ info.solarMonth }} / {{ info.solarYear }}
        </div>

        <!-- Ngày lễ/sự kiện lịch sử (nếu có) -->
        <div v-if="info.holiday" class="text-rose-600 dark:text-rose-400 text-center font-bold text-[13px] mt-3 flex items-center justify-center gap-1.5">
          <span class="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
          {{ info.holiday }}
        </div>
      </div>

      <!-- 2. Khu vực Âm lịch: Ngày/tháng âm, Tiết khí, Can chi -->
      <div class="space-y-3 py-1 pb-4 border-b border-slate-200 dark:border-slate-700">
        <!-- Âm lịch & Tiết khí -->
        <div class="flex items-center justify-between text-base">
          <div class="flex items-center gap-2">
            <span class="text-slate-500 dark:text-slate-400 font-semibold text-[13px] sm:text-sm">Lịch Âm:</span>
            <span class="text-amber-700 dark:text-amber-400 font-extrabold text-lg">
              {{ info.lunarDay }}/{{ info.lunarMonth }}{{ info.isLeap ? ' (Nhuận)' : '' }}
            </span>
            <span
              v-if="info.isShortLunarMonth"
              class="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            >
              29 ngày
            </span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-slate-500 dark:text-slate-400 font-semibold text-[13px] sm:text-sm">Tiết khí:</span>
            <span class="text-emerald-600 dark:text-emerald-400 font-extrabold text-base">
              {{ info.tietKhi }}
            </span>
          </div>
        </div>

        <!-- Can chi ngày / tháng / năm — Mobile -->
        <div class="sm:hidden grid grid-cols-3 pt-1 text-center gap-x-2">
          <div class="flex flex-col items-center">
            <span class="text-slate-400 font-bold text-[13px]">Ngày</span>
            <span class="text-amber-700 dark:text-amber-400 font-extrabold text-base mt-1 whitespace-nowrap">{{ info.dayCanChi }}</span>
          </div>
          <div class="flex flex-col items-center">
            <span class="text-slate-400 font-bold text-[13px]">Tháng</span>
            <span class="text-slate-700 dark:text-slate-200 font-extrabold text-base mt-1 whitespace-nowrap">{{ info.monthCanChi }}</span>
          </div>
          <div class="flex flex-col items-center">
            <span class="text-slate-400 font-bold text-[13px]">Năm</span>
            <span class="text-slate-700 dark:text-slate-200 font-extrabold text-base mt-1 whitespace-nowrap">{{ info.yearCanChi }}</span>
          </div>
        </div>

        <!-- Can chi — Desktop/Tablet Layout -->
        <div class="hidden sm:flex items-center justify-between pt-1 gap-2">
          <div class="flex items-center gap-1.5">
            <span class="text-slate-500 dark:text-slate-400 font-bold text-[13px]">Ngày:</span>
            <span class="text-amber-700 dark:text-amber-400 font-extrabold text-[13px] md:text-sm lg:text-base whitespace-nowrap">{{ info.dayCanChi }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-slate-500 dark:text-slate-400 font-bold text-[13px]">Tháng:</span>
            <span class="text-slate-700 dark:text-slate-200 font-extrabold text-[13px] md:text-sm lg:text-base whitespace-nowrap">{{ info.monthCanChi }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-slate-500 dark:text-slate-400 font-bold text-[13px]">Năm:</span>
            <span class="text-slate-700 dark:text-slate-200 font-extrabold text-[13px] md:text-sm lg:text-base whitespace-nowrap">{{ info.yearCanChi }}</span>
          </div>
        </div>
      </div>

      <!-- 5. Giờ hoàng đạo -->
      <div class="space-y-2">
        <span class="text-[13px] font-bold text-slate-400 dark:text-slate-500 block">Giờ hoàng đạo</span>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
          <span 
            v-for="item in info.hoangDaoList" 
            :key="item.chiName" 
            class="text-[11.5px] sm:text-xs bg-amber-500/5 hover:bg-amber-500/10 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/15 dark:border-amber-500/20 py-1.5 px-2 rounded-xl flex items-center justify-center gap-1 font-bold transition-all text-center whitespace-nowrap"
            :title="item.range"
          >
            <span>{{ item.chiName }} <span class="opacity-60 text-[10.5px] font-medium">{{ item.range }}</span></span>
          </span>
        </div>
      </div>

      <!-- 6. Sự kiện cá nhân trong ngày -->
      <div class="space-y-2 pt-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[13px] font-bold text-slate-400 dark:text-slate-500">Sự kiện cá nhân</span>
          <button
            type="button"
            @click="openAddForThisDay"
            class="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" class="w-3.5 h-3.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Thêm sự kiện
          </button>
        </div>

        <div v-if="dayPersonalEvents.length > 0" class="space-y-1.5">
          <button
            v-for="evt in dayPersonalEvents"
            :key="evt.id"
            type="button"
            @click="openEditForThisDay(evt)"
            class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/20 text-left transition-colors group"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2 h-2 rounded-full bg-sky-500 shrink-0"></span>
              <span class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{{ evt.title }}</span>
            </div>
            <span class="text-[10.5px] font-medium text-sky-700 dark:text-sky-300 shrink-0">
              {{ evt.calendarType === 'lunar' ? 'Âm lịch' : 'Dương lịch' }}{{ evt.repeatYearly ? ' · Hàng năm' : '' }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <EventModal
      v-model="isModalOpen"
      :initial-date="currentBlockDate"
      :edit-event="editingEvent"
      @save="handleSaveEvent"
      @delete="deleteEvent"
    />
  </div>
</template>
