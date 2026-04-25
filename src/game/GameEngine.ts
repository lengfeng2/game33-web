import type { Level, Position } from '@/types'
import { TerrainGrid } from './TerrainGrid'
import { FluidGrid } from './FluidGrid'

export type GameEngineEvent = 'waterCollected' | 'poisonDetected' | 'victory' | 'defeat'

export class GameEngine {
  private terrainGrid: TerrainGrid = new TerrainGrid()
  private fluidGrid: FluidGrid = new FluidGrid()
  private currentLevel: Level | null = null
  private eventListeners: Map<GameEngineEvent, Set<() => void>> = new Map()
  private spoutActive: boolean = false
  private spoutWasActive: boolean = false
  private spoutTimer: number = 0
  private waterCollected: number = 0
  private poisonDetected: boolean = false
  private isRunning: boolean = false
  private lastTime: number = 0

  constructor() {
    this.initEventListeners()
  }

  private initEventListeners() {
    this.eventListeners.set('waterCollected', new Set())
    this.eventListeners.set('poisonDetected', new Set())
    this.eventListeners.set('victory', new Set())
    this.eventListeners.set('defeat', new Set())
  }

  init(level: Level) {
    this.currentLevel = level
    this.terrainGrid.init(level)
    this.fluidGrid.init(this.terrainGrid)
    this.waterCollected = 0
    this.poisonDetected = false
    this.spoutActive = false
    this.spoutWasActive = false
    this.spoutTimer = 0
    this.isRunning = true
    this.lastTime = performance.now()
    
    this.ensureSpoutPath(level)
  }

  private ensureSpoutPath(level: Level) {
    const spoutX = level.spoutPosition.x
    const spoutY = level.spoutPosition.y
    
    for (let y = spoutY + 1; y <= spoutY + 4 && y < level.gridHeight; y++) {
      const cell = this.terrainGrid.getCell(spoutX, y)
      if (cell && cell.type === 'dirt') {
        this.terrainGrid.digCell(spoutX, y)
      }
    }
  }

  getTerrainGrid(): TerrainGrid {
    return this.terrainGrid
  }

  getFluidGrid(): FluidGrid {
    return this.fluidGrid
  }

  getCurrentLevel(): Level | null {
    return this.currentLevel
  }

  getWaterCollected(): number {
    return this.waterCollected
  }

  isPoisonDetected(): boolean {
    return this.poisonDetected
  }

  startSpout() {
    this.spoutActive = true
    this.spoutWasActive = true
  }

  stopSpout() {
    this.spoutActive = false
  }

  toggleSpout() {
    this.spoutActive = !this.spoutActive
    if (this.spoutActive) {
      this.spoutWasActive = true
    }
  }

  isSpoutActive(): boolean {
    return this.spoutActive
  }

  digAt(worldX: number, worldY: number, radius: number = 1): { dug: boolean; hitType: string | null } {
    const gridPos = this.terrainGrid.worldToGrid(worldX, worldY)
    
    let anyDug = false
    let hitType: string | null = null

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          const cellX = gridPos.x + dx
          const cellY = gridPos.y + dy
          
          const cell = this.terrainGrid.getCell(cellX, cellY)
          if (cell) {
            if (cell.type === 'rock') {
              hitType = 'rock'
            } else if (cell.type === 'poison') {
              hitType = 'poison'
            } else if (cell.type === 'steam') {
              hitType = 'steam'
            } else if (cell.type === 'bathtub' || cell.type === 'spout') {
              hitType = 'obstacle'
            } else if (cell.type === 'dirt') {
              if (this.terrainGrid.digCell(cellX, cellY)) {
                anyDug = true
              }
            }
          }
        }
      }
    }

    return { dug: anyDug, hitType }
  }

  update(currentTime: number) {
    if (!this.isRunning || !this.currentLevel) return

    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1)
    this.lastTime = currentTime

    this.updateSpout(deltaTime)
    
    const result = this.fluidGrid.update()
    
    if (result.collected > 0) {
      this.waterCollected += result.collected
      this.emit('waterCollected')
    }
    
    if (result.poisoned && !this.poisonDetected) {
      this.poisonDetected = true
      this.emit('poisonDetected')
    }

    this.checkGameState()
  }

  private updateSpout(deltaTime: number) {
    if (!this.spoutActive || !this.currentLevel) return

    this.spoutTimer += deltaTime

    const spawnInterval = 0.08
    if (this.spoutTimer >= spawnInterval) {
      this.spoutTimer = 0
      
      const spoutX = this.currentLevel.spoutPosition.x
      const spoutY = this.currentLevel.spoutPosition.y
      
      this.fluidGrid.addWater(spoutX, spoutY + 1, 0.3, 'clean')
    }
  }

  private checkGameState() {
    if (!this.currentLevel) return

    if (this.poisonDetected) {
      this.emit('defeat')
      this.isRunning = false
      return
    }

    if (this.waterCollected >= this.currentLevel.requiredWater) {
      this.emit('victory')
      this.isRunning = false
      return
    }

    const waterCells = this.fluidGrid.getAllWaterCells()
    if (this.spoutWasActive && !this.spoutActive && waterCells.length === 0) {
      if (this.waterCollected < this.currentLevel.requiredWater) {
        this.emit('defeat')
        this.isRunning = false
      }
    }
  }

  on(event: GameEngineEvent, callback: () => void) {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      listeners.add(callback)
    }
  }

  off(event: GameEngineEvent, callback: () => void) {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      listeners.delete(callback)
    }
  }

  private emit(event: GameEngineEvent) {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      listeners.forEach(callback => callback())
    }
  }

  restart() {
    if (this.currentLevel) {
      this.init(this.currentLevel)
    }
  }

  stop() {
    this.isRunning = false
  }

  reset() {
    this.terrainGrid.reset()
    this.fluidGrid.reset()
    this.currentLevel = null
    this.isRunning = false
    this.waterCollected = 0
    this.poisonDetected = false
    this.spoutActive = false
  }
}