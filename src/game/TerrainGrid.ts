import type { Cell, CellType, Position, Level } from '@/types'

export class TerrainGrid {
  private cells: Cell[][] = []
  private width: number = 0
  private height: number = 0
  private cellSize: number = 0

  init(level: Level) {
    this.width = level.gridWidth
    this.height = level.gridHeight
    this.cellSize = level.cellSize

    this.cells = []
    for (let y = 0; y < this.height; y++) {
      this.cells[y] = []
      for (let x = 0; x < this.width; x++) {
        this.cells[y][x] = {
          type: 'empty',
          x,
          y,
          isEditable: true
        }
      }
    }

    level.dirtCells.forEach(pos => {
      if (this.isValidPosition(pos)) {
        this.cells[pos.y][pos.x].type = 'dirt'
        this.cells[pos.y][pos.x].isEditable = true
      }
    })

    level.rockCells.forEach(pos => {
      if (this.isValidPosition(pos)) {
        this.cells[pos.y][pos.x].type = 'rock'
        this.cells[pos.y][pos.x].isEditable = false
      }
    })

    level.poisonCells.forEach(pos => {
      if (this.isValidPosition(pos)) {
        this.cells[pos.y][pos.x].type = 'poison'
        this.cells[pos.y][pos.x].isEditable = false
      }
    })

    level.steamCells.forEach(pos => {
      if (this.isValidPosition(pos)) {
        this.cells[pos.y][pos.x].type = 'steam'
        this.cells[pos.y][pos.x].isEditable = false
      }
    })

    if (this.isValidPosition(level.bathtubPosition)) {
      this.cells[level.bathtubPosition.y][level.bathtubPosition.x].type = 'bathtub'
      this.cells[level.bathtubPosition.y][level.bathtubPosition.x].isEditable = false
    }

    if (this.isValidPosition(level.spoutPosition)) {
      this.cells[level.spoutPosition.y][level.spoutPosition.x].type = 'spout'
      this.cells[level.spoutPosition.y][level.spoutPosition.x].isEditable = false
    }
  }

  getWidth(): number {
    return this.width
  }

  getHeight(): number {
    return this.height
  }

  getCellSize(): number {
    return this.cellSize
  }

  isValidPosition(pos: Position): boolean {
    return pos.x >= 0 && pos.x < this.width && pos.y >= 0 && pos.y < this.height
  }

  getCell(x: number, y: number): Cell | null {
    if (this.isValidPosition({ x, y })) {
      return this.cells[y][x]
    }
    return null
  }

  getCellType(x: number, y: number): CellType {
    const cell = this.getCell(x, y)
    return cell ? cell.type : 'empty'
  }

  isEmpty(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'empty'
  }

  isDirt(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'dirt'
  }

  isRock(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'rock'
  }

  isPoison(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'poison'
  }

  isSteam(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'steam'
  }

  isBathtub(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'bathtub'
  }

  isSpout(x: number, y: number): boolean {
    return this.getCellType(x, y) === 'spout'
  }

  isSolid(x: number, y: number): boolean {
    const type = this.getCellType(x, y)
    return type === 'rock' || type === 'dirt'
  }

  isPassable(x: number, y: number): boolean {
    const type = this.getCellType(x, y)
    return type === 'empty' || type === 'bathtub'
  }

  digCell(x: number, y: number): boolean {
    const cell = this.getCell(x, y)
    if (cell && cell.type === 'dirt' && cell.isEditable) {
      this.cells[y][x].type = 'empty'
      return true
    }
    return false
  }

  digArea(centerX: number, centerY: number, radius: number = 1): boolean {
    let anyDug = false
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          if (this.digCell(centerX + dx, centerY + dy)) {
            anyDug = true
          }
        }
      }
    }
    return anyDug
  }

  worldToGrid(worldX: number, worldY: number): Position {
    return {
      x: Math.floor(worldX / this.cellSize),
      y: Math.floor(worldY / this.cellSize)
    }
  }

  gridToWorld(gridX: number, gridY: number): Position {
    return {
      x: gridX * this.cellSize + this.cellSize / 2,
      y: gridY * this.cellSize + this.cellSize / 2
    }
  }

  getAllCells(): Cell[][] {
    return this.cells
  }

  reset() {
    this.cells = []
    this.width = 0
    this.height = 0
  }
}