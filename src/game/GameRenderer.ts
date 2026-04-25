import { Application, Graphics, Container, Text, TextStyle } from 'pixi.js'
import type { Level, Cell } from '@/types'
import { GameEngine } from './GameEngine'

const COLORS = {
  background: 0x87CEEB,
  dirt: 0x8B4513,
  dirtLight: 0xA0522D,
  dirtDark: 0x654321,
  rock: 0x696969,
  rockDark: 0x505050,
  rockLight: 0x808080,
  water: 0x00BFFF,
  waterLight: 0x87CEFA,
  waterDark: 0x0099CC,
  poison: 0x9ACD32,
  poisonDark: 0x556B2F,
  poisonLight: 0xADFF2F,
  steam: 0xE0E0E0,
  steamLight: 0xF5F5F5,
  bathtub: 0xFF6B6B,
  bathtubInner: 0xFFFFFF,
  spout: 0x4A4A4A,
  spoutDark: 0x333333,
  empty: 0xF0E68C
}

const MESSAGES = {
  rock: '岩石无法挖掘！',
  poison: '毒液很危险，不要碰！',
  steam: '蒸汽区域，水会蒸发！',
  obstacle: '这是障碍物！'
}

export class GameRenderer {
  private app: Application | null = null
  private container: HTMLElement | null = null
  private gameEngine: GameEngine | null = null
  
  private terrainLayer: Container = new Container()
  private waterLayer: Container = new Container()
  private uiLayer: Container = new Container()
  private effectsLayer: Container = new Container()
  
  private cellGraphics: Map<string, Graphics> = new Map()
  private waterGraphics: Map<string, Graphics> = new Map()
  
  private waterCountText: Text | null = null
  private messageText: Text | null = null
  private spoutButton: Graphics | null = null
  private isSpoutButtonActive: boolean = false
  
  private messageTimer: number = 0
  private showingMessage: boolean = false

  constructor() {
    this.terrainLayer.name = 'terrain'
    this.waterLayer.name = 'water'
    this.uiLayer.name = 'ui'
    this.effectsLayer.name = 'effects'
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
    this.app.stage.addChild(this.effectsLayer)
    this.app.stage.addChild(this.uiLayer)

    this.renderTerrain(level)
    this.createUI(level)
    this.setupInteraction()

    this.app.ticker.add(() => {
      this.update()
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
    graphics.beginFill(COLORS.empty, 0.2)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.lineStyle(1, 0xCCCCCC, 0.15)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawDirtCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.dirt)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.dirtLight, 0.4)
    graphics.drawCircle(cellSize * 0.25, cellSize * 0.3, 4)
    graphics.drawCircle(cellSize * 0.7, cellSize * 0.6, 5)
    graphics.drawCircle(cellSize * 0.4, cellSize * 0.8, 3)
    graphics.endFill()
    
    graphics.beginFill(COLORS.dirtDark, 0.3)
    graphics.drawCircle(cellSize * 0.6, cellSize * 0.25, 3)
    graphics.drawCircle(cellSize * 0.15, cellSize * 0.7, 4)
    graphics.endFill()
    
    graphics.lineStyle(2, COLORS.dirtDark)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawRockCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.rock)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.rockLight, 0.5)
    graphics.drawPolygon([
      0, 0,
      cellSize * 0.7, 0,
      cellSize * 0.5, cellSize * 0.4,
      0, cellSize * 0.3
    ])
    graphics.endFill()
    
    graphics.beginFill(COLORS.rockDark, 0.4)
    graphics.drawPolygon([
      cellSize * 0.3, cellSize * 0.6,
      cellSize, cellSize * 0.4,
      cellSize, cellSize,
      cellSize * 0.1, cellSize
    ])
    graphics.endFill()
    
    graphics.lineStyle(2, COLORS.rockDark)
    graphics.drawRect(0, 0, cellSize, cellSize)
    
    graphics.lineStyle(1, COLORS.rockDark, 0.5)
    graphics.moveTo(cellSize * 0.2, cellSize * 0.3)
    graphics.lineTo(cellSize * 0.5, cellSize * 0.7)
    graphics.moveTo(cellSize * 0.6, cellSize * 0.2)
    graphics.lineTo(cellSize * 0.8, cellSize * 0.5)
  }

  private drawPoisonCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.poison)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.poisonLight, 0.6)
    graphics.drawCircle(cellSize * 0.3, cellSize * 0.4, 8)
    graphics.drawCircle(cellSize * 0.7, cellSize * 0.6, 7)
    graphics.drawCircle(cellSize * 0.5, cellSize * 0.8, 6)
    graphics.endFill()
    
    graphics.beginFill(COLORS.poisonDark, 0.5)
    graphics.drawCircle(cellSize * 0.2, cellSize * 0.7, 5)
    graphics.drawCircle(cellSize * 0.8, cellSize * 0.3, 5)
    graphics.endFill()
    
    graphics.lineStyle(3, COLORS.poisonDark)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawSteamCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.steam, 0.6)
    graphics.drawRect(0, 0, cellSize, cellSize)
    graphics.endFill()
    
    graphics.beginFill(COLORS.steamLight, 0.8)
    graphics.drawCircle(cellSize * 0.25, cellSize * 0.5, 7)
    graphics.drawCircle(cellSize * 0.5, cellSize * 0.3, 8)
    graphics.drawCircle(cellSize * 0.75, cellSize * 0.6, 6)
    graphics.endFill()
    
    graphics.lineStyle(2, 0xC0C0C0)
    graphics.drawRect(0, 0, cellSize, cellSize)
  }

  private drawBathtubCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.bathtub)
    graphics.drawRoundedRect(2, 2, cellSize - 4, cellSize - 4, 10)
    graphics.endFill()
    
    graphics.beginFill(COLORS.bathtubInner)
    graphics.drawRoundedRect(6, 6, cellSize - 12, cellSize - 12, 8)
    graphics.endFill()
    
    graphics.beginFill(COLORS.water, 0.5)
    graphics.drawRoundedRect(10, cellSize * 0.5, cellSize - 20, cellSize * 0.35, 6)
    graphics.endFill()
    
    graphics.lineStyle(2, 0xCC5555)
    graphics.drawRoundedRect(2, 2, cellSize - 4, cellSize - 4, 10)
  }

  private drawSpoutCell(graphics: Graphics, cellSize: number) {
    graphics.beginFill(COLORS.spout)
    graphics.drawRect(cellSize * 0.25, 0, cellSize * 0.5, cellSize * 0.7)
    graphics.endFill()
    
    graphics.beginFill(COLORS.spoutDark)
    graphics.drawRect(cellSize * 0.3, cellSize * 0.65, cellSize * 0.4, cellSize * 0.3)
    graphics.endFill()
    
    graphics.beginFill(0x888888, 0.3)
    graphics.drawRect(cellSize * 0.3, cellSize * 0.15, cellSize * 0.4, cellSize * 0.1)
    graphics.endFill()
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
      strokeThickness: 3,
      fontWeight: 'bold'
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
      fill: 0xFFFFFF,
      fontWeight: 'bold'
    })
    buttonText.x = width - 105
    buttonText.y = height + 28
    this.uiLayer.addChild(buttonText)

    const messageStyle = new TextStyle({
      fontFamily: 'Arial',
      fontSize: 16,
      fill: 0xFFFF00,
      stroke: 0x000000,
      strokeThickness: 2
    })

    this.messageText = new Text('', messageStyle)
    this.messageText.x = 20
    this.messageText.y = height + 50
    this.messageText.alpha = 0
    this.uiLayer.addChild(this.messageText)
  }

  private drawSpoutButton(x: number, y: number, active: boolean) {
    if (!this.spoutButton) return
    
    this.spoutButton.clear()
    
    const color = active ? 0x4CAF50 : 0xF44336
    const hoverColor = active ? 0x45A049 : 0xD32F2F
    
    this.spoutButton.beginFill(color)
    this.spoutButton.drawRoundedRect(x, y, 100, 45, 8)
    this.spoutButton.endFill()
    
    this.spoutButton.off('pointerover')
    this.spoutButton.off('pointerout')
    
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
    if (!this.gameEngine || !this.app) return

    const position = event.data.global
    const digRadius = 1
    
    const result = this.gameEngine.digAt(position.x, position.y, digRadius)
    
    if (result.dug) {
      this.updateTerrainCell(position.x, position.y)
      this.showDigEffect(position.x, position.y, 'dig')
    }
    
    if (result.hitType) {
      this.showMessage(MESSAGES[result.hitType as keyof typeof MESSAGES] || '无法挖掘！')
      this.showDigEffect(position.x, position.y, result.hitType)
    }
  }

  private showDigEffect(x: number, y: number, type: string) {
    const effect = new Graphics()
    
    if (type === 'dig') {
      effect.beginFill(0xD2691E, 0.6)
      for (let i = 0; i < 5; i++) {
        const offsetX = (Math.random() - 0.5) * 30
        const offsetY = (Math.random() - 0.5) * 30
        effect.drawCircle(offsetX, offsetY, 3 + Math.random() * 2)
      }
      effect.endFill()
    } else if (type === 'rock') {
      effect.beginFill(0xFFD700, 0.8)
      effect.drawStar(0, 0, 5, 15, 7)
      effect.endFill()
    } else if (type === 'poison') {
      effect.beginFill(0xADFF2F, 0.7)
      effect.drawCircle(0, 0, 12)
      effect.endFill()
    } else if (type === 'steam') {
      effect.beginFill(0xFFFFFF, 0.6)
      effect.drawCircle(0, 0, 15)
      effect.endFill()
    }

    effect.x = x
    effect.y = y
    this.effectsLayer.addChild(effect)

    let alpha = 1
    const fadeOut = () => {
      alpha -= 0.05
      effect.alpha = alpha
      effect.y -= 1
      
      if (alpha <= 0) {
        this.effectsLayer.removeChild(effect)
        effect.destroy()
      } else {
        requestAnimationFrame(fadeOut)
      }
    }
    requestAnimationFrame(fadeOut)
  }

  private showMessage(text: string) {
    if (!this.messageText) return
    
    this.messageText.text = text
    this.messageText.alpha = 1
    
    if (this.showingMessage) {
      return
    }
    
    this.showingMessage = true
    let timeLeft = 2
    
    const updateMessage = () => {
      timeLeft -= 0.016
      if (timeLeft <= 0) {
        this.messageText!.alpha = Math.max(0, this.messageText!.alpha - 0.05)
        if (this.messageText!.alpha <= 0) {
          this.showingMessage = false
          return
        }
      }
      requestAnimationFrame(updateMessage)
    }
    requestAnimationFrame(updateMessage)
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

  private update() {
    if (!this.gameEngine || !this.app) return

    const currentTime = performance.now()
    this.gameEngine.update(currentTime)

    this.updateWaterRendering()
    this.updateUI()
  }

  private updateWaterRendering() {
    const fluidGrid = this.gameEngine?.getFluidGrid()
    const terrainGrid = this.gameEngine?.getTerrainGrid()
    
    if (!fluidGrid || !terrainGrid) return

    const waterCells = fluidGrid.getAllWaterCells()
    const cellSize = terrainGrid.getCellSize()

    const activeKeys = new Set(waterCells.map(c => `${c.x},${c.y}`))
    
    for (const [key, graphics] of this.waterGraphics) {
      if (!activeKeys.has(key)) {
        this.waterLayer.removeChild(graphics)
        graphics.destroy()
        this.waterGraphics.delete(key)
      }
    }

    for (const cell of waterCells) {
      const key = `${cell.x},${cell.y}`
      let graphics = this.waterGraphics.get(key)
      
      if (!graphics) {
        graphics = new Graphics()
        this.waterLayer.addChild(graphics)
        this.waterGraphics.set(key, graphics)
      }

      graphics.clear()
      
      const fillAmount = cell.amount
      const waterHeight = cellSize * fillAmount
      const yOffset = cellSize - waterHeight

      let mainColor = COLORS.water
      let lightColor = COLORS.waterLight
      let darkColor = COLORS.waterDark

      if (cell.type === 'poison') {
        mainColor = COLORS.poison
        lightColor = COLORS.poisonLight
        darkColor = COLORS.poisonDark
      } else if (cell.type === 'steam') {
        mainColor = COLORS.steam
        lightColor = COLORS.steamLight
        
        graphics.beginFill(mainColor, 0.5)
        graphics.drawRect(cell.x * cellSize, cell.y * cellSize, cellSize, cellSize)
        graphics.endFill()
        
        graphics.beginFill(lightColor, 0.7)
        const time = Date.now() * 0.002
        for (let i = 0; i < 3; i++) {
          const offsetY = Math.sin(time + i) * 5
          graphics.drawCircle(
            cell.x * cellSize + cellSize * (0.25 + i * 0.25),
            cell.y * cellSize + cellSize * 0.5 + offsetY,
            cellSize * 0.15
          )
        }
        graphics.endFill()
        
        continue
      }

      graphics.beginFill(darkColor, 0.9)
      graphics.drawRect(
        cell.x * cellSize + 2,
        cell.y * cellSize + yOffset + 2,
        cellSize - 4,
        waterHeight - 2
      )
      graphics.endFill()

      graphics.beginFill(mainColor, 0.9)
      graphics.drawRect(
        cell.x * cellSize + 3,
        cell.y * cellSize + yOffset + 3,
        cellSize - 6,
        waterHeight - 4
      )
      graphics.endFill()

      if (fillAmount > 0.2) {
        graphics.beginFill(lightColor, 0.6)
        graphics.drawRect(
          cell.x * cellSize + 5,
          cell.y * cellSize + yOffset + 5,
          cellSize * 0.3,
          Math.min(waterHeight * 0.3, 8)
        )
        graphics.endFill()
      }

      graphics.x = 0
      graphics.y = 0
    }
  }

  private updateUI() {
    if (!this.waterCountText || !this.gameEngine) return

    const level = this.gameEngine.getCurrentLevel()
    if (!level) return

    this.waterCountText.text = 
      `水量: ${Math.floor(this.gameEngine.getWaterCollected())} / ${level.requiredWater}`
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
    this.effectsLayer.removeChildren()
    this.cellGraphics.clear()
    this.waterGraphics.clear()
  }
}