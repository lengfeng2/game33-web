<template>
  <div class="result-container fade-in">
    <div class="result-box">
      <div class="crocodile-icon" :class="{ 'animation-bounce': isVictory }">
        {{ isVictory ? '🎉' : '😢' }}
      </div>
      
      <h2 class="result-title" :class="{ victory: isVictory, defeat: !isVictory }">
        {{ isVictory ? '恭喜过关！' : '挑战失败' }}
      </h2>
      
      <p class="result-message">
        {{ isVictory ? '小鳄鱼成功洗澡了！' : '再试一次吧！' }}
      </p>
      
      <div v-if="isVictory" class="result-stars">
        <span
          v-for="i in 3"
          :key="i"
          class="star"
          :class="{ filled: i <= earnedStars }"
        >⭐</span>
      </div>
      
      <div v-if="isVictory" class="level-info">
        <p>收集水量: {{ waterCollected }} / {{ waterRequired }}</p>
        <p>获得星星: {{ earnedStars }} 颗</p>
      </div>
      
      <div class="result-buttons">
        <button class="btn btn-primary" @click="restartLevel">
          🔄 重新挑战
        </button>
        
        <button v-if="isVictory && hasNextLevel" class="btn btn-success" @click="nextLevel">
          ➡️ 下一关
        </button>
        
        <button class="btn btn-secondary" @click="goToLevelSelect">
          📋 关卡选择
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useGameStore, useLevelStore } from '@/stores'

const router = useRouter()
const gameStore = useGameStore()
const levelStore = useLevelStore()

const { state } = storeToRefs(gameStore)

const isVictory = computed(() => gameStore.isVictory.value)
const waterCollected = computed(() => gameStore.state.waterCollected)

const currentLevel = computed(() => 
  levelStore.getLevelById(gameStore.state.currentLevel)
)

const waterRequired = computed(() => currentLevel.value?.requiredWater || 3)
const earnedStars = computed(() => {
  if (!currentLevel.value) return 0
  const collected = waterCollected.value
  const required = waterRequired.value
  
  if (collected >= required + 2) return 3
  if (collected >= required + 1) return 2
  return 1
})

const hasNextLevel = computed(() => {
  const currentIndex = levelStore.levels.findIndex(
    l => l.id === gameStore.state.currentLevel
  )
  return currentIndex !== -1 && currentIndex < levelStore.levels.length - 1
})

function restartLevel() {
  gameStore.restartLevel()
  router.push('/game')
}

function nextLevel() {
  const currentIndex = levelStore.levels.findIndex(
    l => l.id === gameStore.state.currentLevel
  )
  if (currentIndex !== -1 && currentIndex < levelStore.levels.length - 1) {
    const nextLevelData = levelStore.levels[currentIndex + 1]
    gameStore.setCurrentLevel(nextLevelData.id)
    gameStore.restartLevel()
    router.push('/game')
  }
}

function goToLevelSelect() {
  gameStore.backToLevelSelect()
  router.push('/levels')
}
</script>

<style scoped>
.result-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.75);
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
  backdrop-filter: blur(5px);
}

.result-box {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 25px;
  padding: 50px 70px;
  text-align: center;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
  max-width: 500px;
}

.crocodile-icon {
  font-size: 5rem;
  margin-bottom: 10px;
}

.result-title {
  font-size: 2.2rem;
  font-weight: bold;
  margin-bottom: 15px;
}

.result-title.victory {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.result-title.defeat {
  background: linear-gradient(135deg, #eb3349, #f45c43);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.result-message {
  font-size: 1.1rem;
  color: #666;
  margin-bottom: 25px;
}

.result-stars {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-bottom: 25px;
}

.result-stars .star {
  font-size: 3.5rem;
  color: #ddd;
  transition: all 0.3s ease;
}

.result-stars .star.filled {
  color: #ffd700;
  text-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
}

.level-info {
  background: rgba(102, 126, 234, 0.1);
  border-radius: 15px;
  padding: 20px;
  margin-bottom: 30px;
}

.level-info p {
  font-size: 1rem;
  color: #555;
  margin: 8px 0;
}

.result-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.result-buttons .btn {
  padding: 12px 30px;
  font-size: 1rem;
}
</style>