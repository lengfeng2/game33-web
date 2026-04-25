<template>
  <div class="page-container fade-in">
    <h1 class="page-title">选择关卡</h1>
    
    <div class="level-info">
      <span class="total-stars">⭐ {{ totalStars }} / {{ maxStars }} 颗星</span>
      <span class="completed-levels">📊 已完成 {{ completedLevels.length }} / {{ levels.length }} 关</span>
    </div>
    
    <div class="level-grid">
      <div
        v-for="level in levels"
        :key="level.id"
        class="level-card"
        :class="{ locked: !level.unlocked }"
        @click="selectLevel(level)"
      >
        <span v-if="!level.unlocked" class="lock-icon">🔒</span>
        <span v-else class="level-number">{{ level.id }}</span>
        <span class="level-name">{{ level.name }}</span>
        <div v-if="level.unlocked" class="stars">
          <span
            v-for="i in 3"
            :key="i"
            class="star"
            :class="{ filled: i <= level.stars }"
          >⭐</span>
        </div>
      </div>
    </div>
    
    <button class="btn btn-secondary" @click="goBack">
      ← 返回主页
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useLevelStore, useGameStore } from '@/stores'
import type { Level } from '@/types'

const router = useRouter()
const levelStore = useLevelStore()
const gameStore = useGameStore()

const { levels, totalStars, completedLevels } = storeToRefs(levelStore)

const maxStars = computed(() => levels.value.length * 3)

function selectLevel(level: Level) {
  if (!level.unlocked) return
  
  gameStore.setCurrentLevel(level.id)
  router.push('/game')
}

function goBack() {
  router.push('/')
}
</script>

<style scoped>
.level-info {
  display: flex;
  gap: 30px;
  margin-bottom: 2rem;
}

.total-stars,
.completed-levels {
  background: rgba(255, 255, 255, 0.95);
  padding: 10px 25px;
  border-radius: 25px;
  color: #667eea;
  font-weight: 600;
  font-size: 1rem;
}

.lock-icon {
  font-size: 2.5rem;
}

.level-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #667eea;
}

.level-name {
  font-size: 0.85rem;
  color: #666;
  margin-top: 8px;
  text-align: center;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stars {
  display: flex;
  gap: 3px;
  margin-top: 10px;
}

.star {
  font-size: 1.2rem;
  color: #ddd;
}

.star.filled {
  color: #ffd700;
}
</style>