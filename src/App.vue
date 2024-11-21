<template>
  <div>
    <!-- 修改導航欄 -->
    <nav class="navbar">
      <ul>
        <li><a id="prev-lesson" @click="prevLesson">上一課</a></li>
        <li><a id="current-lesson" class="active">{{ currentLessonName }}</a></li>
        <li><a id="next-lesson" @click="nextLesson">下一課</a></li>
      </ul>
    </nav>

    <!-- 音頻播放器控制區域 -->
    <div class="audio-player">
      <button class="auto-play-btn" @click="autoPlay = !autoPlay">{{ autoPlay ? '自動播放' : '重複播放' }}</button>
      <audio id="audio" ref="audio" :src="audio.src" @play="updatePlayStatus" @pause="updatePlayStatus"
        @timeupdate="updateProgressBar"></audio>
      <input type="range" id="progress-bar" v-model="progress" min="0" max="100" @input="seekAudio" />
      <input type="range" id="speed-control" v-model="playbackRate" min="0.5" max="2" step="0.1" @input="updateSpeed" />
      <label for="speed-control">播放速度: <span id="speed-value">{{ playbackRate }}x</span></label>
      
    </div>

    <!-- 新增計數器組件 -->
    <Counter />

    <!-- 逐字稿顯示區域 -->
    <div class="transcript">
      <p id="transcript-text">
        <template v-for="(item) in transcript" :key="item.time">
          <SentenceRate :progress="audio.currentTime" :start-time="item.time" :end-time="item.end"
            @updateProgress="handleUpdateProgress" @pauseAudio="playPause()">
            <div class="d-flex">
              <span class="auto-play" @click="playSentenceWithNext(item.time, item.end, $event)">↩️</span>
              <span class="sentence" v-if="item.text" :id="item.time" :class="{ highlight: isHighlighted(item.time) }"
                @mouseup="playSentenceDebounce(item.time, item.end, $event)">
                <span v-html="item.text"></span>
              </span>
            </div>

          </SentenceRate>
        </template>
      </p>
    </div>

    <!-- 新增懸浮控制區 -->
    <div class="floating-controls">
      <button id="rewind" @click="rewind">⏪</button>
      <button id="play-pause" @click="playPause">{{ isPlaying ? '⏸️' : '▶️' }}</button>
      <button id="fast-forward" @click="fastForward">⏩</button>
    </div>
  </div>

</template>
<script setup>
import { lessons } from "@/assets/transcript.js";
import { ref, onMounted } from "vue";
import SentenceRate from "@/components/SentenceRate.vue";
import Counter from "@/components/Counter.vue";

// 課程名稱
const currentLessonName = ref("");
// 當前課程索引
const currentLessonIndex = ref(0);
// 逐字稿
const transcript = ref([]);
// 音頻
const audio = ref(null);
// 播放狀態
const isPlaying = ref(false);
// 播放進度
const progress = ref(0);
// 當前播放的句子時間
const currentSentenceTime = ref(null);
// 播放速度
const playbackRate = ref(1);

const autoPlay = ref(false);

const handleUpdateProgress = ($event) => {
  if (autoPlay.value) {
    playSentenceWithNext($event.startTime)
  } else {
    updatePlayTime($event)
  }



}

// 上一課
const prevLesson = () => {
  currentLessonIndex.value = (currentLessonIndex.value - 1 + lessons.length) % lessons.length;
  setLesson(currentLessonIndex.value);
  localStorage.setItem("lessonIndex", currentLessonIndex.value);
};

// 下一課
const nextLesson = () => {
  currentLessonIndex.value = (currentLessonIndex.value + 1) % lessons.length;
  setLesson(currentLessonIndex.value);
  localStorage.setItem("lessonIndex", currentLessonIndex.value);
};

// 倒退
const rewind = () => {
  audio.value.currentTime = 0;
};

// 播放暫停
const playPause = () => {
  if (audio.value.paused) {
    audio.value.play();
  } else {
    audio.value.pause();
  }
};

// 快進
const fastForward = () => {
  audio.value.currentTime = audio.value.duration;
};

// 設置課程
const setLesson = (lessonIndex) => {
  // 設置當前課程
  currentLessonIndex.value = lessonIndex;
  const lesson = lessons[lessonIndex];
  // 設置逐字稿
  transcript.value = lesson.transcript;
  // 設置課程名稱
  currentLessonName.value = lesson.title;
  // 設置音頻
  audio.value = new Audio(lesson.audioSrc);
};

// 更新播放狀態
const updatePlayStatus = () => {
  isPlaying.value = !audio.value.paused;
};

// 更新播放時間
const updatePlayTime = (info) => {
  playSentence(info.startTime, info.endTime, { target: info.event });
}

// 更新播放進度條
const updateProgressBar = (event) => {
  progress.value = (audio.value.currentTime / audio.value.duration) * 100;
  highlightCurrentSentence();
};

// 調整音頻時間
const seekAudio = () => {
  audio.value.currentTime = (progress.value / 100) * audio.value.duration;
};

// 播放指定句子
const playSentence = (startTime, endTime, event) => {
  audio.value.currentTime = startTime;
  setTimeout(() => {
    audio.value.play();
  }, 50);
  currentSentenceTime.value = startTime;
  const spanElement = event.target;
  spanElement.classList.add('highlight');
  const stopPlayback = () => {
    if (audio.value.currentTime >= endTime + 0.3) {
      audio.value.pause();
      audio.value.removeEventListener('timeupdate', stopPlayback);
      spanElement.classList.remove('highlight');
    }
  };
  audio.value.addEventListener('timeupdate', stopPlayback);
}

let debounceTimer = ref(null);

const playSentenceDebounce = (startTime, endTime, event) => {  
  if (!debounceTimer.value && window.getSelection().toString().length === 0) {
    debounceTimer.value = setTimeout(() => {
      playSentence(startTime, endTime, event);
      clearTimeout(debounceTimer.value);
      debounceTimer.value = null
    }, 200);
  } else {
    clearTimeout(debounceTimer.value);
    debounceTimer.value = null
  }
}

// 播放指定句子並跳到下一個句子
const playSentenceWithNext = (startTime) => {
  audio.value.currentTime = startTime;
  setTimeout(() => {
    audio.value.play();
    setTimeout(highlightCurrentSentence);
  }, 50);
  currentSentenceTime.value = startTime;
}

// 高亮當前播放的句子
const highlightCurrentSentence = () => {
  transcript.value.forEach(item => {
    if (audio.value.currentTime >= item.time && audio.value.currentTime <= item.end) {
      currentSentenceTime.value = item.time;
    }
  });
};

// 判斷是否高亮
const isHighlighted = (time) => {
  return currentSentenceTime.value === time;
};

// 更新播放速度
const updateSpeed = () => {
  audio.value.playbackRate = playbackRate.value;
};

// 初始化
const init = () => {
  // 讀取 localStorage 中的 lessonIndex
  const lessonIndex = parseInt(localStorage.getItem("lessonIndex")) || 0;
  // 設置當前課程索引
  currentLessonIndex.value = lessonIndex;
  // 設置當前課程
  setLesson(lessonIndex);
  // 設置音頻的初始播放速度
  audio.value.playbackRate = playbackRate.value;
};

init();

onMounted(() => {
  document.addEventListener('keydown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.code === 'Space') {
      console.log('space');
      playPause();
    }
  });
});

</script>
