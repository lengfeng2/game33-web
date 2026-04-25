import { createRouter, createWebHistory } from 'vue-router'
import { useGameStore } from '@/stores'

const routes = [
  {
    path: '/',
    name: 'Start',
    component: () => import('@/components/StartPage.vue'),
    beforeEnter: () => {
      const gameStore = useGameStore()
      gameStore.setGamePhase('start')
      return true
    }
  },
  {
    path: '/levels',
    name: 'LevelSelect',
    component: () => import('@/components/LevelSelect.vue'),
    beforeEnter: () => {
      const gameStore = useGameStore()
      gameStore.setGamePhase('levelSelect')
      return true
    }
  },
  {
    path: '/game',
    name: 'Game',
    component: () => import('@/components/GamePage.vue'),
    beforeEnter: () => {
      const gameStore = useGameStore()
      gameStore.startLevel()
      return true
    }
  },
  {
    path: '/result',
    name: 'Result',
    component: () => import('@/components/ResultPage.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router