<template>
  <slot></slot>
  <div class="d-flex sentence-scrubber">
    <input type="range" :value="progress" :min="min" :max="max" step="0.1" @input="updateProgress" />
    <button class="pause-marker" @click="pauseAudio" aria-label="暫停">⏸</button>
  </div>
  <!-- <span>{{ progress }} {{ min }} {{ max }}</span> -->
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  progress: {
    type: Number,
    default: 1,
  },
  startTime: {
    type: Number,
    default: 0,
  },
  endTime: {
    type: Number,
    default: 0,
  },
});


const emits = defineEmits(['updateProgress', 'pauseAudio']); // 明確聲明 updateProgress 事件



const progress = computed(() => {
  return parseFloat(props.progress * 100).toFixed(1)
})

const min = parseFloat(props.startTime * 100).toFixed(1)
const max = parseFloat(props.endTime * 100).toFixed(1)

const updateProgress = (event) => {
  emits('updateProgress', {
    startTime: parseFloat(event.target.value / 100),
    endTime: props.endTime,
    event: document.getElementById(props.startTime)
  }); // 使用 emits 而不是 emit
};

const pauseAudio = () => {
  emits('pauseAudio');
};
</script>

<style scoped></style>
