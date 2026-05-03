<template>
  <div class="counter-container">
    <div class="counter-display">計數: {{ count }}</div>
    <div class="counter-controls">
      <button @click="decrease">-</button>
      <button @click="increase">+</button>
      <button @click="reset" class="reset-btn">重置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';

const count = ref(0);

// 從 localStorage 讀取初始值
onMounted(() => {
  const savedCount = localStorage.getItem('counter');
  if (savedCount !== null) {
    count.value = parseInt(savedCount);
  }
});

// 監聽 count 的變化並保存到 localStorage
watch(count, (newValue) => {
  localStorage.setItem('counter', newValue.toString());
});

const increase = () => {
  count.value++;
};

const decrease = () => {
  count.value--;
};

const reset = () => {
  count.value = 0;
};
</script>

<style scoped>
.counter-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  width: min(calc(100% - 24px), 820px);
  margin: 12px auto 0;
  padding: 10px 12px;
  border: 1px solid var(--line, #dbe4dd);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.76);
  box-shadow: 0 8px 18px rgba(22, 38, 31, 0.06);
  text-align: center;
}

.counter-display {
  color: var(--ink-soft, #5d6961);
  font-size: 0.88rem;
  font-weight: 800;
  text-align: left;
}

.counter-controls {
  display: grid;
  grid-template-columns: 38px 38px 58px;
  gap: 7px;
}

.counter-controls button {
  min-height: 38px;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: 8px;
  background-color: var(--moss, #1d6f5c);
  color: white;
  font-size: 0.96rem;
  font-weight: 900;
  cursor: pointer;
}

.counter-controls button:hover {
  background-color: var(--moss-dark, #12483c);
}

.counter-controls button:active {
  transform: translateY(1px) scale(0.99);
}

.reset-btn {
  background-color: var(--clay, #b84a2f) !important;
  font-size: 0.82rem !important;
}

.reset-btn:hover {
  background-color: #8f321f !important;
}

@media (max-width: 380px) {
  .counter-container {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .counter-display {
    text-align: center;
  }

  .counter-controls {
    grid-template-columns: 1fr 1fr 1.2fr;
  }
}
</style> 
