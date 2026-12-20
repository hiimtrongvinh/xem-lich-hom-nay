<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number],
    required: true
  },
  options: {
    type: Array,
    required: true
  },
  buttonClass: {
    type: String,
    default: 'w-20 px-2.5 py-2 text-base font-bold'
  },
  align: {
    type: String,
    default: 'center'
  },
  disabled: {
    type: Boolean,
    default: false
  },
  emptyWhenDisabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const isOpen = ref(false)
const containerRef = ref(null)
const menuRef = ref(null)

const normalizedOptions = computed(() => {
  return props.options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return { label: String(opt.label), value: opt.value, disabled: Boolean(opt.disabled) }
    }
    return { label: String(opt), value: opt, disabled: false }
  })
})

const selectedLabel = computed(() => {
  const found = normalizedOptions.value.find((o) => o.value === props.modelValue)
  return found ? found.label : String(props.modelValue)
})

async function toggle() {
  if (props.disabled) return
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    await nextTick()
    const menu = menuRef.value
    const selectedEl = menu?.querySelector('[data-selected="true"]')
    if (menu && selectedEl) {
      menu.scrollTop = selectedEl.offsetTop - (menu.clientHeight - selectedEl.offsetHeight) / 2
    }
  }
}

function selectOption(value) {
  emit('update:modelValue', value)
  emit('change', value)
  isOpen.value = false
}

function handleClickOutside(e) {
  if (containerRef.value && !containerRef.value.contains(e.target)) {
    isOpen.value = false
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape') {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="containerRef" class="relative inline-block">
    <button
      type="button"
      :disabled="disabled"
      @click="toggle"
      :class="[
        'border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none transition-all flex items-center justify-between gap-1.5',
        disabled
          ? 'bg-slate-100 dark:bg-slate-800/60 opacity-60 cursor-not-allowed'
          : 'bg-slate-50 dark:bg-slate-800/80 hover:border-amber-400 dark:hover:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 cursor-pointer',
        isOpen ? 'border-amber-500 ring-2 ring-amber-500/20' : '',
        buttonClass
      ]"
    >
      <span :class="['flex-1 truncate', align === 'center' ? 'text-center' : 'text-left']">{{ disabled && emptyWhenDisabled ? '\u00A0' : selectedLabel }}</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="2.5"
        stroke="currentColor"
        class="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150"
        :class="isOpen ? 'rotate-180 text-amber-600 dark:text-amber-400' : ''"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
      </svg>
    </button>

    <div
      v-if="isOpen"
      ref="menuRef"
      class="absolute left-0 right-0 mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-56 overflow-y-auto py-1"
    >
      <button
        v-for="opt in normalizedOptions"
        :key="opt.value"
        type="button"
        :disabled="opt.disabled"
        :data-selected="opt.value === modelValue ? 'true' : undefined"
        @click="!opt.disabled && selectOption(opt.value)"
        :class="[
          'w-full px-2.5 py-1.5 text-sm transition-colors text-center block',
          opt.disabled
            ? 'text-slate-300 dark:text-slate-600 line-through cursor-not-allowed'
            : opt.value === modelValue
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300 font-medium'
        ]"
      >
        {{ opt.label }}
      </button>
    </div>
  </div>
</template>
