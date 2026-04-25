import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Level, Position } from '@/types'

const defaultLevels: Level[] = [
  {
    id: 1,
    name: '初次尝试',
    gridWidth: 16,
    gridHeight: 12,
    cellSize: 40,
    spoutPosition: { x: 2, y: 0 },
    bathtubPosition: { x: 13, y: 10 },
    dirtCells: [
      ...generateRect(0, 1, 16, 1),
      ...generateRect(0, 2, 1, 10),
      ...generateRect(1, 3, 12, 6),
      ...generateRect(13, 8, 3, 3),
    ],
    rockCells: [
      { x: 14, y: 7 },
      { x: 15, y: 7 },
    ],
    poisonCells: [],
    steamCells: [],
    requiredWater: 3,
    unlocked: true,
    completed: false,
    stars: 0
  },
  {
    id: 2,
    name: '小心毒液',
    gridWidth: 16,
    gridHeight: 12,
    cellSize: 40,
    spoutPosition: { x: 2, y: 0 },
    bathtubPosition: { x: 13, y: 10 },
    dirtCells: [
      ...generateRect(0, 1, 16, 1),
      ...generateRect(0, 2, 1, 10),
      ...generateRect(1, 3, 14, 6),
      ...generateRect(13, 8, 3, 3),
    ],
    rockCells: [
      { x: 7, y: 3 },
      { x: 7, y: 4 },
      { x: 7, y: 5 },
      { x: 7, y: 6 },
      { x: 14, y: 7 },
      { x: 15, y: 7 },
    ],
    poisonCells: [
      { x: 5, y: 5 },
      { x: 5, y: 6 },
      { x: 5, y: 7 },
    ],
    steamCells: [],
    requiredWater: 4,
    unlocked: false,
    completed: false,
    stars: 0
  },
  {
    id: 3,
    name: '蒸汽迷宫',
    gridWidth: 16,
    gridHeight: 12,
    cellSize: 40,
    spoutPosition: { x: 2, y: 0 },
    bathtubPosition: { x: 13, y: 10 },
    dirtCells: [
      ...generateRect(0, 1, 16, 1),
      ...generateRect(0, 2, 1, 10),
      ...generateRect(1, 3, 14, 6),
      ...generateRect(13, 8, 3, 3),
    ],
    rockCells: [
      { x: 6, y: 3 },
      { x: 6, y: 4 },
      { x: 6, y: 5 },
      { x: 10, y: 3 },
      { x: 10, y: 4 },
      { x: 10, y: 5 },
      { x: 14, y: 7 },
      { x: 15, y: 7 },
    ],
    poisonCells: [
      { x: 4, y: 6 },
      { x: 4, y: 7 },
    ],
    steamCells: [
      { x: 8, y: 5 },
      { x: 8, y: 6 },
      { x: 8, y: 7 },
    ],
    requiredWater: 5,
    unlocked: false,
    completed: false,
    stars: 0
  },
  {
    id: 4,
    name: '复杂管道',
    gridWidth: 16,
    gridHeight: 12,
    cellSize: 40,
    spoutPosition: { x: 2, y: 0 },
    bathtubPosition: { x: 13, y: 10 },
    dirtCells: [
      ...generateRect(0, 1, 16, 1),
      ...generateRect(0, 2, 1, 10),
      ...generateRect(1, 3, 5, 3),
      ...generateRect(1, 5, 14, 4),
      ...generateRect(13, 8, 3, 3),
    ],
    rockCells: [
      { x: 5, y: 2 },
      { x: 5, y: 3 },
      { x: 5, y: 4 },
      { x: 9, y: 6 },
      { x: 9, y: 7 },
      { x: 14, y: 7 },
      { x: 15, y: 7 },
    ],
    poisonCells: [
      { x: 7, y: 6 },
      { x: 7, y: 7 },
      { x: 7, y: 8 },
    ],
    steamCells: [
      { x: 11, y: 5 },
      { x: 11, y: 6 },
    ],
    requiredWater: 6,
    unlocked: false,
    completed: false,
    stars: 0
  },
  {
    id: 5,
    name: '终极挑战',
    gridWidth: 16,
    gridHeight: 12,
    cellSize: 40,
    spoutPosition: { x: 2, y: 0 },
    bathtubPosition: { x: 13, y: 10 },
    dirtCells: [
      ...generateRect(0, 1, 16, 1),
      ...generateRect(0, 2, 1, 10),
      ...generateRect(1, 3, 14, 6),
      ...generateRect(13, 8, 3, 3),
    ],
    rockCells: [
      { x: 4, y: 3 },
      { x: 4, y: 4 },
      { x: 4, y: 5 },
      { x: 8, y: 3 },
      { x: 8, y: 4 },
      { x: 8, y: 5 },
      { x: 12, y: 3 },
      { x: 12, y: 4 },
      { x: 12, y: 5 },
      { x: 14, y: 7 },
      { x: 15, y: 7 },
    ],
    poisonCells: [
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 10, y: 5 },
      { x: 10, y: 6 },
    ],
    steamCells: [
      { x: 7, y: 7 },
      { x: 8, y: 7 },
      { x: 9, y: 7 },
    ],
    requiredWater: 7,
    unlocked: false,
    completed: false,
    stars: 0
  }
]

function generateRect(startX: number, startY: number, width: number, height: number): Position[] {
  const cells: Position[] = []
  for (let x = startX; x < startX + width; x++) {
    for (let y = startY; y < startY + height; y++) {
      cells.push({ x, y })
    }
  }
  return cells
}

export const useLevelStore = defineStore('level', () => {
  const levels = ref<Level[]>(defaultLevels)

  const unlockedLevels = computed(() => levels.value.filter(level => level.unlocked))
  const completedLevels = computed(() => levels.value.filter(level => level.completed))
  const totalStars = computed(() => levels.value.reduce((sum, level) => sum + level.stars, 0))

  function getLevelById(id: number): Level | undefined {
    return levels.value.find(level => level.id === id)
  }

  function unlockNextLevel(currentId: number) {
    const currentIndex = levels.value.findIndex(level => level.id === currentId)
    if (currentIndex !== -1 && currentIndex < levels.value.length - 1) {
      levels.value[currentIndex + 1].unlocked = true
    }
  }

  function completeLevel(levelId: number, stars: number = 3) {
    const level = getLevelById(levelId)
    if (level) {
      level.completed = true
      if (stars > level.stars) {
        level.stars = stars
      }
      unlockNextLevel(levelId)
    }
  }

  function hasUnlockedLevel(levelId: number): boolean {
    const level = getLevelById(levelId)
    return level ? level.unlocked : false
  }

  return {
    levels,
    unlockedLevels,
    completedLevels,
    totalStars,
    getLevelById,
    unlockNextLevel,
    completeLevel,
    hasUnlockedLevel
  }
})