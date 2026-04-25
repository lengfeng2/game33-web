import { Application, Graphics, Container, Text, TextStyle } from 'pixi.js'
import type { Level, WaterParticle, Cell } from '@/types'
import { GameEngine } from './GameEngine'

const COLORS = {
  background: 0x87CEEB,
  dirt: 0x8B4513,
  dirtLight: 0xA0522D,
  rock: 0x696969,
  rockDark: 0x505050,
  water: 0x00BFFF,
  waterLight: 0x87CEFA,
  poison: 0x9ACD32,
  poisonDark: 0x6B8E23,
  steam: 0xE0E0E0,
  steamLight: 0xF0F0F0,
  bathtub: 0xFF6B6B,
  bathtubInner: 0xFFFFFF,
  spout: 0x4A4A4A,
  spoutDark: 0x333333,
  empty: 0xF0E68C
}

export class GameRenderer {
  private app: Application | null = null
  private container: HTMLElement | null = null
  private gameEngine: GameEngine | null = null
  
  private terrainLayer: Container = new Container()
  private waterLayer: Container = new Container()
  private uiLayer: Container = new Container()
  
  private cellGraphics: Map<string, Graphics> = new Map()
  private particleGraphics: Map<number, Graphics> = new Map()
  
  private waterCountText: Text | null = null
  private spoutButton: Graphics | null = null
  private isSpoutButtonActive: boolean = false

  constructor() {
    this.terrainLayer.name = 'terrain'
    this.waterLayer.name = 'water'
    this.uiLayer.name = 'ui'
  }

  async init(container: HTMLElement, gameEngine: GameEngine) {
    this.container = container
    this.gameEngine = gameEngine
    
    const level = gameEngine.getCurrentLevel()
    if (!level) throw new Error('No level initialized')

    const width = level.gridWidth * level.cellSize
    const height = level.gridHeight * level.cellSize + 80

    this.app = new Application({
      width,
      height,
      background: COLORS.background,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true
    })

    container.innerHTML = ''
    container.appendChild(this.app.view as unknown as HTMLElement)

    this.app.stage.addChild(this.terrainLayer)
    this.app.stage.addChild(this.waterLayer)
    this.app.stage.addChild(this.uiLayer)

    this.renderTerrain(level)
    this.createUI(level)
    this.setupInteraction()

    this.app.ticker.add((delta) => {
      this.update(delta)
    })
  }

  private renderTerrain(level: Level) {
    this.terrainLayer.removeChildren()
    this.cellGraphics.clear()

    const grid = this.gameEngine?.getTerrainGrid()
    if (!grid) return

    const cells = grid.getAllCells()
    const cellSize = grid.getCellSize()

    for (let y = 0; y < cells.length; y++) {
      for (let x = 0; x < cells[y].length; x++) {
        const cell = cells[y][x]
        const graphics = new Graphics()
        
        this.drawCell(graphics, cell, cellSize)
        
        graphics.x = x * cellSize
        graphics.y = y * cellSize
        
        this.terrainLayer.addChild(graphics)
        this.cellGraphics.set(`${x},${y}`, graphics)
      }
    }
  }

  private drawCell(graphics: Graphics, cell: Cell, cellSize: number) {
    graphics.clear()
    
    switch (cell.type) {
      case 'dirt':
        this.drawDirtCell(graphics, cellSize)
        break
      case 'rock':
        this.drawRockCell(graphics, cellSize)
        break
      case 'poison':
        this.drawPoisonCell(graphics, cellSize)
        break
      case 'steam':
        this.drawSteamCell(graphics, cellSize)
        break
      case 'bathtub':
        this.drawBathtubCell(graphics, cellSize)
        break
      case 'spout':
        this.drawSpoutCell(graphics, cellSize)
        break
      case 'empty':
      default:
        this.drawEmptyCell(graphics, cellSize)
        break
    }
  }

  private drawEmptyCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.empty, 0.3)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.lineStyle(1, 0xCCCCCC, 0.2)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawDirtCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.dirt)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.dirtLight, 0.5)
    graphics.drawCircle(cellSize * 0.3, cellSize * 0.3, 5)
    graphics.drawCircle(cellSize * 0.7, cellSize * 0.6, 4)
    graphics.drawCircle(cellSize * 0.4, cellSize * 0.8, 3)
    graphics.endFill()
    
    graphics.lineStyle(2, 0x654321)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawRockCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.rock)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.rockDark, 0.5)
    graphics.drawPolygon([
      0, 0,
      cellSize * 0.6, 0,
      cellSize * 0.4, cellSize * 0.5,
      0, cellSize * 0.3
    ])
    graphics.endFill()
    
    graphics.lineStyle(2, 0x404040)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawPoisonCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.poison)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.poisonDark, 0.7)
    const time = Date.now() * 0.001
    for (let i = 0; i < 3; i++) {
      const offsetX = Math.sin(time + i) * 5
      const offsetY = Math.cos(time + i) * 5
      graphics.drawCircle(
        cellSize * (0.25 + i * 0.25) + offsetX,
        cellSize * 0.5 + offsetY,
        6
      )
    }
    graphics.endFill()
    
    graphics.lineStyle(2, 0x556B2F)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawSteamCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.steam, 0.5)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.steamLight, 0.7)
    const time = Date.now() * 0.002
    for (let i = 0; i < 4; i++) {
      const offsetY = Math.sin(time + i * 1.5) * 3
      graphics.drawCircle(
        cellSize * (0.2 + i * 0.2),
        cellSize * 0.5 + offsetY,
        5
      )
    }
    graphics.endFill()
    
    graphics.lineStyle(2, 0xC0C0C0)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawBathtubCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.bathtub)
    graphics.drawRoundedRect(2, 2, cellSize - 4, cellSize - 4, 8)
    graphics.endFill()
    
    graphics.beginFill(COLORS.bathtubInner)
    graphics.drawRoundedRect(6, 6, cellSize - 12, cellSize - 12, 6)
    graphics.endFill()
    
    graphics.beginFill(COLORS.water, 0.6)
    graphics.drawRoundedRect(10, cellSize * 0.6, cellSize - 20, cellSize * 0.3, 4)
    graphics.endFill()
  }

  private drawSpoutCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.spout)
    graphics.drawRect(cellSize * 0.3, 0, cellSize * 0.4, cellSize * 0.6)
    graphics.endFill()
    
    graphics.beginFill(COLORS.spoutDark)
    graphics.drawRect(cellSize * 0.35, cellSize * 0.6, cellSize * 0.3, cellSize * 0.3)
    graphics.endFill()
    
    if (this.gameEngine?.isSpoutActive()) {
      graphics.beginFill(COLORS.water, 0.8)
      graphics.drawRoundedRect(
        cellSize * 0.38,
        cellSize * 0.9,
        cellSize * 0.24,
        cellSize * 0.15,
        4
      )
      graphics.endFill()
    }
  }

  private createUI(level: Level) {
    this.uiLayer.removeChildren()
    
    const width = level.gridWidth * level.cellSize
    const height = level.gridHeight * level.cellSize

    const waterStyle = new TextStyle({
      fontFamily: 'Arial',
      fontSize: 20,
      fill: 0xFFFFFF,
      stroke: 0x000000,
      strokeThickness: 3
    })

    this.waterCountText = new Text(
      `水量: ${this.gameEngine?.getWaterCollected() || 0} / ${level.requiredWater}`,
      waterStyle
    )
    this.waterCountText.x = 20
    this.waterCountText.y = height + 25
    this.uiLayer.addChild(this.waterCountText)

    this.spoutButton = new Graphics()
    this.drawSpoutButton(width - 120, height + 15, false)
    this.spoutButton.eventMode = 'static'
    this.spoutButton.cursor = 'pointer'
    
    this.spoutButton.on('pointerdown', () => {
      this.toggleSpout()
    })
    
    this.uiLayer.addChild(this.spoutButton)

    const buttonText = new Text('水龙头', {
      fontFamily: 'Arial',
      fontSize: 16,
      fill: 0xFFFFFF
    })
    buttonText.x = width - 105
    buttonText.y = height + 28
    this.uiLayer.addChild(buttonText)
  }

  private drawSpoutButton(x: number, y: number, active: boolean) {
    if (!this.spoutButton) return
    
    this.spoutButton.clear()
    
    const color = active ? 0x4CAF50 : 0xF44336
    const hoverColor = active ? 0x45A049 : 0xD32F2F
    
    this.spoutButton.beginFill(color)
    this.spoutButton.drawRoundedRect(x, y, 100, 45, 8)
    this.spoutButton.endFill()
    
    this.spoutButton.on('pointerover', () => {
      this.spoutButton?.clear()
      this.spoutButton?.beginFill(hoverColor)
      this.spoutButton?.drawRoundedRect(x, y, 100, 45, 8)
      this.spoutButton?.endFill()
    })
    
    this.spoutButton.on('pointerout', () => {
      this.drawSpoutButton(x, y, this.isSpoutButtonActive)
    })
  }

  private toggleSpout() {
    if (!this.gameEngine) return
    
    this.gameEngine.toggleSpout()
    this.isSpoutButtonActive = this.gameEngine.isSpoutActive()
    
    const level = this.gameEngine.getCurrentLevel()
    if (level) {
      const width = level.gridWidth * level.cellSize
      const height = level.gridHeight * level.cellSize
      this.drawSpoutButton(width - 120, height + 15, this.isSpoutButtonActive)
    }
  }

  private setupInteraction() {
    if (!this.app) return

    let isDragging = false

    const onPointerDown = (event: any) => {
      isDragging = true
      this.handleDig(event)
    }

    const onPointerMove = (event: any) => {
      if (isDragging) {
        this.handleDig(event)
      }
    }

    const onPointerUp = () => {
      isDragging = false
    }

    this.app.stage.eventMode = 'static'
    this.app.stage.hitArea = this.app.screen
    
    this.app.stage.on('pointerdown', onPointerDown)
    this.app.stage.on('pointermove', onPointerMove)
    this.app.stage.on('pointerup', onPointerUp)
    this.app.stage.on('pointerupoutside', onPointerUp)
  }

  private handleDig(event: any) {
    if (!this.gameEngine) return

    const position = event.data.global
    const digRadius = 1
    
    if (this.gameEngine.digAt(position.x, position.y, digRadius)) {
      this.updateTerrainCell(position.x, position.y)
    }
  }

  private updateTerrainCell(worldX: number, worldY: number) {
    const grid = this.gameEngine?.getTerrainGrid()
    if (!grid) return

    const gridPos = grid.worldToGrid(worldX, worldY)
    const radius = 1

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          const cellX = gridPos.x + dx
          const cellY = gridPos.y + dy
          const cell = grid.getCell(cellX, cellY)
          const graphics = this.cellGraphics.get(`${cellX},${cellY}`)
          
          if (cell && graphics) {
            this.drawCell(graphics, cell, grid.getCellSize())
          }
        }
      }
    }
  }

  private update(delta: number) {
    if (!this.gameEngine || !this.app) return

    const currentTime = performance.now()
    this.gameEngine.update(currentTime)

    this.updateWaterParticles()
    this.updateUI()
  }

  private updateWaterParticles() {
    const particles = this.gameEngine?.getWaterPhysics().getParticles() || []
    
    const activeIds = new Set(particles.map(p => p.id))
    
    for (const [id, graphics] of this.particleGraphics) {
      if (!activeIds.has(id)) {
        this.waterLayer.removeChild(graphics)
        graphics.destroy()
        this.particleGraphics.delete(id)
      }
    }

    for (const particle of particles) {
      if (!particle.active) continue

      let graphics = this.particleGraphics.get(particle.id)
      
      if (!graphics) {
        graphics = new Graphics()
        this.waterLayer.addChild(graphics)
        this.particleGraphics.set(particle.id, graphics)
      }

      graphics.clear()
      
      let color = COLORS.water
      if (particle.type === 'poison') {
        color = COLORS.poison
      } else if (particle.type === 'steam') {
        color = COLORS.steam
      }

      graphics.beginFill(color, particle.type === 'steam' ? 0.6 : 0.9)
      graphics.drawCircle(0, 0, particle.type === 'steam' ? 10 : 8)
      graphics.endFill()

      if (particle.type === 'clean') {
        graphics.beginFill(COLORS.waterLight, 0.5)
        graphics.drawCircle(-2, -2, 3)
        graphics.endFill()
      }

      graphics.x = particle.x
      graphics.y = particle.y
    }
  }

  private updateUI() {
    if (!this.waterCountText || !this.gameEngine) return

    const level = this.gameEngine.getCurrentLevel()
    if (!level) return

    this.waterCountText.text = 
      `水量: ${this.gameEngine.getWaterCollected()} / ${level.requiredWater}`
  }

  async destroy() {
    if (this.app) {
      this.app.ticker.stop()
      this.app.destroy(true)
      this.app = null
    }
    
    this.container = null
    this.gameEngine = null
    this.terrainLayer.removeChildren()
    this.waterLayer.removeChildren()
    this.uiLayer.removeChildren()
    this.cellGraphics.clear()
    this.particleGraphics.clear()
  }
}