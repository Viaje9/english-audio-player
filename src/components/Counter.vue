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
  margin: 1rem;
  padding: 1rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  text-align: center;
}

.counter-display {
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
}

.counter-controls button {
  margin: 0 0.5rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  background-color: #4CAF50;
  color: white;
  cursor: pointer;
}

.counter-controls button:hover {
  background-color: #45a049;
}

.reset-btn {
  background-color: #f44336 !important;
}

.reset-btn:hover {
  background-color: #da190b !important;
}
</style> 