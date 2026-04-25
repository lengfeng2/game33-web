import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { GameState } from '@/types'

export const useGameStore = defineStore('game', () => {
  const state = ref<GameState>({
    currentLevel: 1,
    gamePhase: 'start',
    waterCollected: 0,
    waterRequired: 3,
    isDigging: false,
    digRadius: 1
  })

  const isPlaying = computed(() => state.value.gamePhase === 'playing')
  const isPaused = computed(() => state.value.gamePhase === 'paused')
  const isVictory = computed(() => state.value.gamePhase === 'victory')
  const isDefeat = computed(() => state.value.gamePhase === 'defeat')
  const isInGame = computed(() => ['playing', 'paused', 'victory', 'defeat'].includes(state.value.gamePhase))

  function setGamePhase(phase: GameState['gamePhase']) {
    state.value.gamePhase = phase
  }

  function setCurrentLevel(level: number) {
    state.value.currentLevel = level
  }

  function startGame() {
    state.value.gamePhase = 'levelSelect'
  }

  function startLevel() {
    state.value.gamePhase = 'playing'
    state.value.waterCollected = 0
  }

  function pauseGame() {
    state.value.gamePhase = 'paused'
  }

  function resumeGame() {
    state.value.gamePhase = 'playing'
  }

  function collectWater() {
    state.value.waterCollected++
  }

  function resetWaterCollected() {
    state.value.waterCollected = 0
  }

  function checkVictory() {
    return state.value.waterCollected >= state.value.waterRequired
  }

  function setVictory() {
    state.value.gamePhase = 'victory'
  }

  function setDefeat() {
    state.value.gamePhase = 'defeat'
  }

  function restartLevel() {
    state.value.gamePhase = 'playing'
    state.value.waterCollected = 0
    state.value.isDigging = false
  }

  function backToLevelSelect() {
    state.value.gamePhase = 'levelSelect'
  }

  return {
    state,
    isPlaying,
    isPaused,
    isVictory,
    isDefeat,
    isInGame,
    setGamePhase,
    setCurrentLevel,
    startGame,
    startLevel,
    pauseGame,
    resumeGame,
    collectWater,
    resetWaterCollected,
    checkVictory,
    setVictory,
    setDefeat,
    restartLevel,
    backToLevelSelect
  }
})