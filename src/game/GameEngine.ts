import type { Level, Position } from '@/types'
import { TerrainGrid } from './TerrainGrid'
import { WaterPhysics } from './WaterPhysics'

export type GameEngineEvent = 'waterCollected' | 'poisonDetected' | 'victory' | 'defeat'

export class GameEngine {
  private terrainGrid: TerrainGrid = new TerrainGrid()
  private waterPhysics: WaterPhysics = new WaterPhysics()
  private currentLevel: Level | null = null
  private eventListeners: Map<GameEngineEvent, Set<() => void>> = new Map()
  private spoutActive: boolean = false
  private spoutTimer: number = 0
  private particlesSpawned: number = 0
  private maxParticles: number = 50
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
    this.waterPhysics.init(this.terrainGrid)
    this.waterCollected = 0
    this.poisonDetected = false
    this.spoutActive = false
    this.spoutTimer = 0
    this.particlesSpawned = 0
    this.isRunning = true
    this.lastTime = performance.now()
    
    this.ensureSpoutPath(level)
  }

  private ensureSpoutPath(level: Level) {
    const spoutX = level.spoutPosition.x
    const spoutY = level.spoutPosition.y
    
    for (let y = spoutY + 1; y <= spoutY + 3 && y < level.gridHeight; y++) {
      const cell = this.terrainGrid.getCell(spoutX, y)
      if (cell && cell.type === 'dirt') {
        this.terrainGrid.digCell(spoutX, y)
      }
    }
  }

  getTerrainGrid(): TerrainGrid {
    return this.terrainGrid
  }

  getWaterPhysics(): WaterPhysics {
    return this.waterPhysics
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
  }

  stopSpout() {
    this.spoutActive = false
  }

  toggleSpout() {
    this.spoutActive = !this.spoutActive
  }

  isSpoutActive(): boolean {
    return this.spoutActive
  }

  digAt(worldX: number, worldY: number, radius: number = 1): boolean {
    const gridPos = this.terrainGrid.worldToGrid(worldX, worldY)
    return this.terrainGrid.digArea(gridPos.x, gridPos.y, radius)
  }

  update(currentTime: number) {
    if (!this.isRunning || !this.currentLevel) return

    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1)
    this.lastTime = currentTime

    this.updateSpout(deltaTime)
    this.waterPhysics.update(deltaTime)
    this.checkWaterCollection()
    this.checkGameState()
  }

  private updateSpout(deltaTime: number) {
    if (!this.spoutActive || !this.currentLevel) return

    this.spoutTimer += deltaTime

    const spawnInterval = 0.12
    if (this.spoutTimer >= spawnInterval && this.particlesSpawned < this.maxParticles) {
      this.spoutTimer = 0
      
      const cellSize = this.terrainGrid.getCellSize()
      const spoutX = this.currentLevel.spoutPosition.x
      const spoutY = this.currentLevel.spoutPosition.y

      const spawnX = spoutX * cellSize + cellSize * 0.5 + (Math.random() - 0.5) * (cellSize * 0.3)
      const spawnY = spoutY * cellSize + cellSize * 0.95

      const gridBelow = this.terrainGrid.getCell(spoutX, spoutY + 1)
      if (gridBelow && (gridBelow.type === 'dirt' || gridBelow.type === 'rock')) {
        this.terrainGrid.digCell(spoutX, spoutY + 1)
      }

      this.waterPhysics.createParticle(
        spawnX,
        spawnY,
        'clean'
      )
      this.particlesSpawned++
    }
  }

  private checkWaterCollection() {
    if (!this.currentLevel) return

    const particles = this.waterPhysics.getParticles()
    
    for (const particle of particles) {
      if (!particle.active) continue

      if (this.waterPhysics.isParticleInBathtub(particle, this.currentLevel.bathtubPosition)) {
        if (particle.type === 'clean') {
          this.waterCollected++
          this.emit('waterCollected')
        } else if (particle.type === 'poison') {
          this.poisonDetected = true
          this.emit('poisonDetected')
        }
        this.waterPhysics.removeParticle(particle.id)
      }

      if (particle.type === 'poison' && !this.poisonDetected) {
        const gridPos = this.terrainGrid.worldToGrid(particle.x, particle.y)
        const cell = this.terrainGrid.getCell(gridPos.x, gridPos.y)
        if (cell && cell.type === 'bathtub') {
          this.poisonDetected = true
          this.emit('poisonDetected')
        }
      }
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

    const particles = this.waterPhysics.getParticles()
    const activeParticles = particles.filter(p => p.active)
    
    if (!this.spoutActive && activeParticles.length === 0 && this.particlesSpawned > 0) {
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
    this.waterPhysics.reset()
    this.currentLevel = null
    this.isRunning = false
    this.waterCollected = 0
    this.poisonDetected = false
    this.spoutActive = false
    this.particlesSpawned = 0
  }
}