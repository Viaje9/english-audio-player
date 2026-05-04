<template>
  <div class="app-shell">
    <nav class="navbar">
      <ul>
        <li>
          <a id="prev-lesson" class="lesson-link" @click="prevLesson" aria-label="上一課">
            <ChevronLeft :size="18" stroke-width="2.4" />
            <span>上一課</span>
          </a>
        </li>
        <li><a id="current-lesson" class="active">{{ currentLessonName }}</a></li>
        <li>
          <a id="next-lesson" class="lesson-link" @click="nextLesson" aria-label="下一課">
            <span>下一課</span>
            <ChevronRight :size="18" stroke-width="2.4" />
          </a>
        </li>
      </ul>
    </nav>

    <div class="audio-player">
      <button class="auto-play-btn" @click="autoPlay = !autoPlay">
        <Repeat2 :size="17" stroke-width="2.3" />
        <span>{{ autoPlay ? '自動播放' : '重複播放' }}</span>
      </button>
      <audio id="audio" ref="audio" :src="audio.src" @play="updatePlayStatus" @pause="updatePlayStatus"
        @timeupdate="updateProgressBar"></audio>
      <div class="control-field progress-field">
        <label for="progress-bar">進度</label>
        <input type="range" id="progress-bar" v-model="progress" min="0" max="100" @input="seekAudio" />
      </div>
      <div class="control-field speed-field">
        <label for="speed-control">速度 <span id="speed-value">{{ playbackRate }}x</span></label>
        <input type="range" id="speed-control" v-model="playbackRate" min="0.5" max="2" step="0.1" @input="updateSpeed" />
      </div>

    </div>

    <Counter />

    <div class="transcript">
      <p id="transcript-text">
        <template v-for="(item) in transcript" :key="item.time">
          <SentenceRate :progress="audio.currentTime" :start-time="item.time" :end-time="item.end"
            @updateProgress="handleUpdateProgress" @pauseAudio="playPause()">
            <div class="d-flex sentence-line">
              <button class="auto-play sentence-repeat" @click="playSentenceWithNext(item.time, item.end, $event)" aria-label="從這句開始播放">
                <CornerDownRight :size="15" stroke-width="2.4" />
              </button>
              <span class="sentence" v-if="item.text" :id="item.time" :ref="el => setSentenceElement(item.time, el)"
                :class="{ highlight: isHighlighted(item.time) }"
                @mouseup="playSentenceDebounce(item.time, item.end, $event)">
                <span v-html="item.text"></span>
              </span>
            </div>

          </SentenceRate>
        </template>
      </p>
    </div>

    <div class="floating-controls">
      <button id="rewind" @click="rewind" aria-label="倒退 5 秒">
        <Rewind :size="21" fill="currentColor" stroke-width="2.2" />
      </button>
      <button id="play-pause" class="primary-control" @click="playPause" :aria-label="isPlaying ? '暫停' : '播放'">
        <Pause v-if="isPlaying" :size="25" fill="currentColor" stroke-width="2.2" />
        <Play v-else :size="25" fill="currentColor" stroke-width="2.2" />
      </button>
      <button id="fast-forward" @click="fastForward" aria-label="快轉 5 秒">
        <FastForward :size="21" fill="currentColor" stroke-width="2.2" />
      </button>
    </div>
  </div>

</template>
<script setup>
import { lessons } from "@/assets/transcript.js";
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from "vue";
import SentenceRate from "@/components/SentenceRate.vue";
import Counter from "@/components/Counter.vue";
import { ChevronLeft, ChevronRight, CornerDownRight, FastForward, Pause, Play, Repeat2, Rewind } from "lucide-vue-next";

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
const SKIP_SECONDS = 5;
const CENTER_ROOT_MARGIN = "-42% 0px -42% 0px";
const sentenceElements = new Map();
let activeSentenceObserver = null;
let observedSentenceElement = null;
let pendingCenterFrame = null;
let keydownHandler = null;

const setSentenceElement = (time, element) => {
  if (element) {
    sentenceElements.set(time, element);
    return;
  }

  sentenceElements.delete(time);
};

const scrollSentenceToCenter = (element) => {
  if (!element) return;

  if (pendingCenterFrame) {
    window.cancelAnimationFrame(pendingCenterFrame);
  }

  pendingCenterFrame = window.requestAnimationFrame(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
      inline: "nearest",
    });
    pendingCenterFrame = null;
  });
};

const clearActiveSentenceObserver = () => {
  activeSentenceObserver?.disconnect();
  activeSentenceObserver = null;
  observedSentenceElement = null;
};

const centerHighlightedSentence = async (time) => {
  clearActiveSentenceObserver();

  if (time === null) return;

  await nextTick();
  const element = sentenceElements.get(time);
  if (!element) return;

  observedSentenceElement = element;

  if (!("IntersectionObserver" in window)) {
    scrollSentenceToCenter(element);
    return;
  }

  activeSentenceObserver = new IntersectionObserver(([entry]) => {
    if (!entry || entry.isIntersecting || observedSentenceElement !== element) return;
    scrollSentenceToCenter(element);
  }, {
    root: null,
    rootMargin: CENTER_ROOT_MARGIN,
    threshold: 0,
  });

  activeSentenceObserver.observe(element);
};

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
  updateCurrentTime(audio.value.currentTime - SKIP_SECONDS);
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
  updateCurrentTime(audio.value.currentTime + SKIP_SECONDS);
};

const updateCurrentTime = (time) => {
  const duration = Number.isFinite(audio.value.duration) ? audio.value.duration : 0;
  audio.value.currentTime = duration ? Math.min(Math.max(time, 0), duration) : Math.max(time, 0);
  syncPlaybackProgress();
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
  syncPlaybackProgress();
};

const syncPlaybackProgress = () => {
  if (!Number.isFinite(audio.value.duration) || audio.value.duration === 0) {
    progress.value = 0;
    return;
  }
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
  const currentSentence = transcript.value.find(item => audio.value.currentTime >= item.time && audio.value.currentTime <= item.end);
  currentSentenceTime.value = currentSentence?.time ?? null;
};

// 判斷是否高亮
const isHighlighted = (time) => {
  return currentSentenceTime.value === time;
};

watch(currentSentenceTime, (time, previousTime) => {
  if (time !== previousTime) {
    centerHighlightedSentence(time);
  }
});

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
  keydownHandler = (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      playPause();
    }
  };
  document.addEventListener('keydown', keydownHandler);
});

onBeforeUnmount(() => {
  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler);
  }
  clearActiveSentenceObserver();
  if (pendingCenterFrame) {
    window.cancelAnimationFrame(pendingCenterFrame);
  }
});

</script>
