<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { convertSolar2Lunar, convertLunar2Solar, getLunarMonthDays } from '~/utils/lunar'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  initialDate: {
    type: Date,
    default: null
  },
  editEvent: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'save', 'delete'])

const title = ref('')
const calendarType = ref('solar')
const repeatYearly = ref(true)
const day = ref(1)
const month = ref(1)
const year = ref(new Date().getFullYear())
const isLeap = ref(false)
const errorMsg = ref('')

function fillFromDate(dateObj, targetCalType) {
  const d = dateObj || new Date()
  if (targetCalType === 'solar') {
    day.value = d.getDate()
    month.value = d.getMonth() + 1
    year.value = d.getFullYear()
    isLeap.value = false
  } else {
    const [ld, lm, ly, ll] = convertSolar2Lunar(d.getDate(), d.getMonth() + 1, d.getFullYear())
    day.value = ld
    month.value = lm
    year.value = ly
    isLeap.value = ll === 1
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    errorMsg.value = ''
    if (props.editEvent) {
      title.value = props.editEvent.title
      calendarType.value = props.editEvent.calendarType
      repeatYearly.value = props.editEvent.repeatYearly
      day.value = props.editEvent.day
      month.value = props.editEvent.month
      year.value = props.editEvent.year || new Date().getFullYear()
      isLeap.value = Boolean(props.editEvent.isLeap)
    } else {
      title.value = ''
      calendarType.value = 'solar'
      repeatYearly.value = true
      fillFromDate(props.initialDate || new Date(), 'solar')
    }
  }
)

function switchCalendarType(type) {
  if (calendarType.value === type) return
  calendarType.value = type
  errorMsg.value = ''
  if (!props.editEvent) {
    fillFromDate(props.initialDate || new Date(), type)
  }
}

const canSelectLeap = computed(() => {
  return calendarType.value === 'lunar' && !repeatYearly.value && getLunarMonthDays(month.value, year.value, 1) > 0
})

const lunarMonthDays = computed(() => {
  if (calendarType.value !== 'lunar' || repeatYearly.value) return 30
  return getLunarMonthDays(month.value, year.value, isLeap.value ? 1 : 0)
})

const dayOptions = computed(() => {
  if (calendarType.value === 'solar') {
    const maxDays = repeatYearly.value
      ? new Date(2024, month.value, 0).getDate()
      : new Date(year.value, month.value, 0).getDate()
    return Array.from({ length: maxDays }, (_, i) => ({
      label: String(i + 1).padStart(2, '0'),
      value: i + 1
    }))
  }
  const isShort = !repeatYearly.value && lunarMonthDays.value === 29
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

watch([month, year, calendarType, repeatYearly, isLeap], () => {
  if (!canSelectLeap.value && isLeap.value) {
    isLeap.value = false
  }
  const maxDays =
    calendarType.value === 'solar'
      ? repeatYearly.value
        ? new Date(2024, month.value, 0).getDate()
        : new Date(year.value, month.value, 0).getDate()
      : (!repeatYearly.value && lunarMonthDays.value === 29 ? 29 : 30)
  if (day.value > maxDays) {
    day.value = maxDays
  }
})

function close() {
  emit('update:modelValue', false)
}

function handleSubmit() {
  const trimmed = title.value.trim()
  if (!trimmed) {
    errorMsg.value = 'Vui lòng nhập tên sự kiện.'
    return
  }

  if (calendarType.value === 'lunar' && !repeatYearly.value) {
    const res = convertLunar2Solar(day.value, month.value, year.value, isLeap.value ? 1 : 0)
    if (res[0] === 0) {
      errorMsg.value = isLeap.value
        ? `Năm ${year.value} không có tháng ${month.value} nhuận hoặc ngày không tồn tại.`
        : `Ngày ${day.value}/${month.value}/${year.value} âm lịch không tồn tại.`
      return
    }
  }

  emit('save', {
    title: trimmed,
    calendarType: calendarType.value,
    day: day.value,
    month: month.value,
    year: year.value,
    isLeap: calendarType.value === 'lunar' ? isLeap.value : false,
    repeatYearly: repeatYearly.value
  })
  close()
}

function handleDelete() {
  if (props.editEvent) {
    emit('delete', props.editEvent.id)
    close()
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.modelValue) {
    close()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      @click.self="close"
    >
      <div class="w-full max-w-[468px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
        <!-- Header -->
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {{ editEvent ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện cá nhân' }}
          </h3>
          <button
            type="button"
            @click="close"
            class="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
            aria-label="Đóng"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <!-- Tên sự kiện -->
          <div class="space-y-1.5">
            <label for="event-title-input" class="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
              Tên sự kiện
            </label>
            <input
              id="event-title-input"
              v-model="title"
              type="text"
              maxlength="80"
              placeholder="Ví dụ: Giỗ ông nội, Sinh nhật mẹ, Đóng tiền nhà..."
              class="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-all"
            />
          </div>

          <!-- Loại lịch & Kiểu lặp -->
          <div class="flex items-start gap-2 sm:grid sm:grid-cols-2 sm:gap-3">
            <div class="flex-auto min-w-0 space-y-1.5">
              <span class="text-sm font-semibold text-slate-700 dark:text-slate-300 block">Loại lịch</span>
              <div class="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 flex gap-0.5 sm:gap-1">
                <button
                  type="button"
                  @click="switchCalendarType('solar')"
                  class="flex-auto py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap"
                  :class="calendarType === 'solar' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400'"
                >
                  Dương lịch
                </button>
                <button
                  type="button"
                  @click="switchCalendarType('lunar')"
                  class="flex-auto py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap"
                  :class="calendarType === 'lunar' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400'"
                >
                  Âm lịch
                </button>
              </div>
            </div>

            <div class="flex-auto min-w-0 space-y-1.5">
              <span class="text-sm font-semibold text-slate-700 dark:text-slate-300 block">Lặp lại</span>
              <div class="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 flex gap-0.5 sm:gap-1">
                <button
                  type="button"
                  @click="repeatYearly = true"
                  class="flex-auto py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap"
                  :class="repeatYearly ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400'"
                >
                  Hàng năm
                </button>
                <button
                  type="button"
                  @click="repeatYearly = false"
                  class="flex-auto py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap"
                  :class="!repeatYearly ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 dark:text-slate-400'"
                >
                  Một lần
                </button>
              </div>
            </div>
          </div>

          <!-- Chọn Ngày / Tháng (/ Năm) -->
          <div class="space-y-2">
            <div
              class="flex items-center justify-between gap-x-2 gap-y-1.5"
              :class="calendarType === 'lunar' && !repeatYearly && lunarMonthDays === 29 ? 'flex-wrap sm:flex-nowrap' : ''"
            >
              <span
                class="text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                :class="calendarType === 'lunar' && !repeatYearly && lunarMonthDays === 29 ? 'w-full sm:w-auto' : ''"
              >
                Thời gian ({{ calendarType === 'solar' ? 'Dương lịch' : 'Âm lịch' }})
              </span>
              <span
                v-if="calendarType === 'lunar' && !repeatYearly && lunarMonthDays === 29"
                class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap sm:mr-auto"
              >
                Tháng thiếu (29 ngày)
              </span>
              <label
                v-if="calendarType === 'lunar'"
                for="modal-leap-chk"
                class="inline-flex items-center gap-2 text-xs select-none font-medium whitespace-nowrap transition-colors"
                :class="canSelectLeap ? 'text-slate-600 dark:text-slate-300 cursor-pointer' : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'"
              >
                <input id="modal-leap-chk" v-model="isLeap" :disabled="!canSelectLeap" type="checkbox" class="sr-only" />
                <span
                  class="w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0"
                  :class="!canSelectLeap
                    ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    : isLeap
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'"
                >
                  <svg v-if="isLeap && canSelectLeap" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-3 h-3">
                    <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
                  </svg>
                </span>
                <span>Tháng nhuận</span>
              </label>
            </div>

            <div class="grid grid-cols-3 gap-2.5 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium shrink-0">Ngày</span>
                <CustomSelect v-model="day" :options="dayOptions" class="w-full sm:w-auto" button-class="w-full sm:w-[70px] px-2 py-2 text-sm font-bold" />
              </div>
              <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium shrink-0">Tháng</span>
                <CustomSelect v-model="month" :options="monthOptions" class="w-full sm:w-auto" button-class="w-full sm:w-[70px] px-2 py-2 text-sm font-bold" />
              </div>
              <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span
                  class="text-xs sm:text-sm font-medium shrink-0 transition-colors"
                  :class="repeatYearly ? 'text-slate-400 dark:text-slate-600' : 'text-slate-600 dark:text-slate-300'"
                >
                  Năm
                </span>
                <CustomSelect
                  v-model="year"
                  :options="yearOptions"
                  :disabled="repeatYearly"
                  empty-when-disabled
                  class="w-full sm:w-auto"
                  button-class="w-full sm:w-[92px] px-2 py-2 text-sm font-bold"
                />
              </div>
            </div>
          </div>

          <p v-if="errorMsg" class="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {{ errorMsg }}
          </p>

          <!-- Storage Notice -->
          <p class="text-xs leading-relaxed text-slate-400 dark:text-slate-500">
            Sự kiện chỉ lưu trên trình duyệt này và sẽ mất nếu bạn xóa dữ liệu web.
          </p>

          <!-- Actions -->
          <div class="flex items-center justify-between gap-2 pt-1">
            <button
              v-if="editEvent"
              type="button"
              @click="handleDelete"
              class="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              Xóa sự kiện
            </button>
            <div v-else></div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="close"
                class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                class="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md shadow-amber-500/15 transition-all"
              >
                {{ editEvent ? 'Cập nhật' : 'Lưu sự kiện' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
