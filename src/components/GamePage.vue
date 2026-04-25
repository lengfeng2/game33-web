<template>
  <div class="game-container">
    <div class="game-hud">
      <button class="btn btn-danger" @click="goBack">
        ← 返回
      </button>
      <div class="water-counter">
        💧 水量: {{ waterCollected }} / {{ waterRequired }}
      </div>
      <button class="btn btn-primary" @click="restartLevel">
        🔄 重试
      </button>
    </div>
    
    <div ref="gameCanvasRef" class="game-canvas"></div>
    
    <div class="instruction">
      提示：点击或拖动鼠标挖掘泥土，点击"水龙头"按钮开始放水
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useGameStore, useLevelStore } from '@/stores'
import { GameEngine } from '@/game/GameEngine'
import { GameRenderer } from '@/game/GameRenderer'

const router = useRouter()
const gameStore = useGameStore()
const levelStore = useLevelStore()

const { state } = storeToRefs(gameStore)

const gameCanvasRef = ref<HTMLElement | null>(null)
let gameEngine: GameEngine | null = null
let gameRenderer: GameRenderer | null = null

const waterCollected = computed(() => gameStore.state.waterCollected)
const waterRequired = computed(() => {
  const level = levelStore.getLevelById(gameStore.state.currentLevel)
  return level?.requiredWater || 3
})

onMounted(() => {
  initGame()
})

onUnmounted(() => {
  destroyGame()
})

async function initGame() {
  const level = levelStore.getLevelById(gameStore.state.currentLevel)
  if (!level || !gameCanvasRef.value) return

  gameEngine = new GameEngine()
  gameEngine.init(level)

  gameEngine.on('waterCollected', () => {
    gameStore.collectWater()
  })

  gameEngine.on('victory', () => {
    handleVictory()
  })

  gameEngine.on('defeat', () => {
    handleDefeat()
  })

  gameRenderer = new GameRenderer()
  await gameRenderer.init(gameCanvasRef.value, gameEngine)
}

function handleVictory() {
  const level = levelStore.getLevelById(gameStore.state.currentLevel)
  if (level) {
    const stars = calculateStars()
    levelStore.completeLevel(level.id, stars)
  }
  gameStore.setVictory()
  router.push('/result')
}

function handleDefeat() {
  gameStore.setDefeat()
  router.push('/result')
}

function calculateStars(): number {
  const level = levelStore.getLevelById(gameStore.state.currentLevel)
  if (!level) return 0

  const collected = gameStore.state.waterCollected
  const required = level.requiredWater

  if (collected >= required + 2) return 3
  if (collected >= required + 1) return 2
  return 1
}

function goBack() {
  destroyGame()
  gameStore.backToLevelSelect()
  router.push('/levels')
}

function restartLevel() {
  if (gameEngine) {
    gameEngine.restart()
    gameStore.restartLevel()
  }
}

function destroyGame() {
  if (gameRenderer) {
    gameRenderer.destroy()
    gameRenderer = null
  }
  if (gameEngine) {
    gameEngine.stop()
    gameEngine.reset()
    gameEngine = null
  }
}
</script>

<style scoped>
.game-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #87CEEB 0%, #98D8E8 100%);
  position: relative;
}

.game-hud {
  position: absolute;
  top: 20px;
  left: 20px;
  right: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: none;
  z-index: 10;
}

.game-hud .btn {
  pointer-events: auto;
  padding: 10px 25px;
  font-size: 1rem;
}

.water-counter {
  background: rgba(0, 0, 0, 0.6);
  padding: 12px 30px;
  border-radius: 25px;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 600;
  backdrop-filter: blur(5px);
}

.game-canvas {
  border-radius: 15px;
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.25);
  overflow: hidden;
}

.instruction {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 12px 30px;
  border-radius: 25px;
  font-size: 0.95rem;
  pointer-events: none;
  backdrop-filter: blur(5px);
  white-space: nowrap;
}
</style>