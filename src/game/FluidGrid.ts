import { TerrainGrid } from './TerrainGrid'
import type { CellType } from '@/types'

export interface FluidCell {
  x: number
  y: number
  amount: number
  type: 'clean' | 'poison' | 'steam'
}

const MAX_WATER = 1.0
const MIN_WATER = 0.0001
const FLOW_SPEED = 0.5
const SIDE_FLOW_SPEED = 0.3

export class FluidGrid {
  private width: number = 0
  private height: number = 0
  private terrainGrid: TerrainGrid | null = null
  
  private cells: Map<string, FluidCell> = new Map()
  private tempCells: Map<string, FluidCell> = new Map()

  init(terrainGrid: TerrainGrid) {
    this.terrainGrid = terrainGrid
    this.width = terrainGrid.getWidth()
    this.height = terrainGrid.getHeight()
    this.cells.clear()
    this.tempCells.clear()
  }

  private getKey(x: number, y: number): string {
    return `${x},${y}`
  }

  private getCell(x: number, y: number): FluidCell | undefined {
    return this.cells.get(this.getKey(x, y))
  }

  private setCell(x: number, y: number, cell: FluidCell) {
    this.cells.set(this.getKey(x, y), cell)
  }

  private removeCell(x: number, y: number) {
    this.cells.delete(this.getKey(x, y))
  }

  private isValid(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height
  }

  private isBlocked(x: number, y: number): boolean {
    if (!this.terrainGrid || !this.isValid(x, y)) return true
    const type = this.terrainGrid.getCellType(x, y)
    return type === 'rock' || type === 'dirt'
  }

  private isBathtub(x: number, y: number): boolean {
    if (!this.terrainGrid) return false
    return this.terrainGrid.getCellType(x, y) === 'bathtub'
  }

  private isPoison(x: number, y: number): boolean {
    if (!this.terrainGrid) return false
    return this.terrainGrid.getCellType(x, y) === 'poison'
  }

  private isSteam(x: number, y: number): boolean {
    if (!this.terrainGrid) return false
    return this.terrainGrid.getCellType(x, y) === 'steam'
  }

  addWater(x: number, y: number, amount: number = MAX_WATER, type: 'clean' | 'poison' | 'steam' = 'clean') {
    if (!this.isValid(x, y) || this.isBlocked(x, y)) return false

    const existingCell = this.getCell(x, y)
    if (existingCell) {
      const newAmount = Math.min(existingCell.amount + amount, MAX_WATER)
      existingCell.amount = newAmount
      if (type === 'poison' || (type === 'clean' && existingCell.type === 'poison')) {
        existingCell.type = 'poison'
      } else if (type === 'steam') {
        existingCell.type = 'steam'
      }
    } else if (amount > 0) {
      const newCell: FluidCell = {
        x,
        y,
        amount: Math.min(amount, MAX_WATER),
        type
      }
      this.setCell(x, y, newCell)
    }
    return true
  }

  getWaterAmount(x: number, y: number): number {
    const cell = this.getCell(x, y)
    return cell ? cell.amount : 0
  }

  getWaterType(x: number, y: number): 'clean' | 'poison' | 'steam' | null {
    const cell = this.getCell(x, y)
    return cell ? cell.type : null
  }

  getAllWaterCells(): FluidCell[] {
    return Array.from(this.cells.values()).filter(c => c.amount > MIN_WATER)
  }

  update(): { collected: number; poisoned: boolean } {
    let collectedWater = 0
    let isPoisoned = false

    this.tempCells = new Map()
    for (const [key, cell] of this.cells) {
      this.tempCells.set(key, { ...cell })
    }

    const cellsToProcess = Array.from(this.cells.values())
      .filter(c => c.amount > MIN_WATER)
      .sort((a, b) => b.y - a.y)

    for (const cell of cellsToProcess) {
      if (cell.type === 'steam') {
        this.updateSteamCell(cell)
        continue
      }

      if (this.isBathtub(cell.x, cell.y)) {
        if (cell.type === 'clean') {
          collectedWater += cell.amount
        } else if (cell.type === 'poison') {
          isPoisoned = true
        }
        this.removeCell(cell.x, cell.y)
        continue
      }

      if (this.isPoison(cell.x, cell.y) && cell.type === 'clean') {
        const tempCell = this.tempCells.get(this.getKey(cell.x, cell.y))
        if (tempCell) {
          tempCell.type = 'poison'
        }
      }

      if (this.isSteam(cell.x, cell.y) && cell.type === 'clean') {
        const tempCell = this.tempCells.get(this.getKey(cell.x, cell.y))
        if (tempCell) {
          tempCell.type = 'steam'
        }
      }

      this.updateFluidCell(cell)
    }

    this.cells = new Map()
    for (const [key, cell] of this.tempCells) {
      if (cell.amount > MIN_WATER) {
        this.cells.set(key, cell)
      }
    }

    return { collected: collectedWater, poisoned: isPoisoned }
  }

  private updateFluidCell(cell: FluidCell) {
    if (!this.terrainGrid) return

    const tempCell = this.tempCells.get(this.getKey(cell.x, cell.y))
    if (!tempCell || tempCell.amount <= MIN_WATER) return

    const currentAmount = tempCell.amount
    let remaining = currentAmount

    const belowY = cell.y + 1
    if (this.isValid(cell.x, belowY)) {
      if (this.isBathtub(cell.x, belowY)) {
        this.transferWater(tempCell, cell.x, cell.y, cell.x, belowY, remaining)
        return
      }

      if (!this.isBlocked(cell.x, belowY)) {
        const belowCell = this.tempCells.get(this.getKey(cell.x, belowY))
        const belowAmount = belowCell ? belowCell.amount : 0
        const canReceive = MAX_WATER - belowAmount

        if (canReceive > MIN_WATER) {
          const toTransfer = Math.min(remaining, canReceive, FLOW_SPEED)
          if (toTransfer > MIN_WATER) {
            this.transferWater(tempCell, cell.x, cell.y, cell.x, belowY, toTransfer)
            remaining -= toTransfer
          }
        }
      }
    }

    if (remaining <= MIN_WATER) return

    const pressure = remaining / MAX_WATER
    const sideAmount = remaining * 0.5

    const leftX = cell.x - 1
    const rightX = cell.x + 1

    let canGoLeft = false
    let canGoRight = false

    if (this.isValid(leftX, cell.y) && !this.isBlocked(leftX, cell.y)) {
      const leftDownBlocked = this.isValid(leftX, belowY) && this.isBlocked(leftX, belowY)
      canGoLeft = leftDownBlocked || (this.isValid(leftX, belowY) && !this.isBlocked(leftX, belowY))
    }

    if (this.isValid(rightX, cell.y) && !this.isBlocked(rightX, cell.y)) {
      const rightDownBlocked = this.isValid(rightX, belowY) && this.isBlocked(rightX, belowY)
      canGoRight = rightDownBlocked || (this.isValid(rightX, belowY) && !this.isBlocked(rightX, belowY))
    }

    if (canGoLeft && canGoRight) {
      const leftCell = this.tempCells.get(this.getKey(leftX, cell.y))
      const rightCell = this.tempCells.get(this.getKey(rightX, cell.y))
      
      const leftAmount = leftCell ? leftCell.amount : 0
      const rightAmount = rightCell ? rightCell.amount : 0

      if (leftAmount < rightAmount) {
        const toTransfer = Math.min(remaining * 0.6, SIDE_FLOW_SPEED)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, leftX, cell.y, toTransfer)
          remaining -= toTransfer
        }
      } else if (rightAmount < leftAmount) {
        const toTransfer = Math.min(remaining * 0.6, SIDE_FLOW_SPEED)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, rightX, cell.y, toTransfer)
          remaining -= toTransfer
        }
      } else {
        const toTransfer = Math.min(remaining * 0.4, SIDE_FLOW_SPEED * 0.5)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, leftX, cell.y, toTransfer)
          this.transferWater(tempCell, cell.x, cell.y, rightX, cell.y, toTransfer)
          remaining -= toTransfer * 2
        }
      }
    } else if (canGoLeft) {
      const toTransfer = Math.min(remaining * 0.8, SIDE_FLOW_SPEED)
      if (toTransfer > MIN_WATER) {
        this.transferWater(tempCell, cell.x, cell.y, leftX, cell.y, toTransfer)
        remaining -= toTransfer
      }
    } else if (canGoRight) {
      const toTransfer = Math.min(remaining * 0.8, SIDE_FLOW_SPEED)
      if (toTransfer > MIN_WATER) {
        this.transferWater(tempCell, cell.x, cell.y, rightX, cell.y, toTransfer)
        remaining -= toTransfer
      }
    }

    tempCell.amount = Math.max(remaining, 0)
  }

  private updateSteamCell(cell: FluidCell) {
    const tempCell = this.tempCells.get(this.getKey(cell.x, cell.y))
    if (!tempCell || tempCell.amount <= MIN_WATER) return

    const currentAmount = tempCell.amount
    let remaining = currentAmount

    const aboveY = cell.y - 1
    if (this.isValid(cell.x, aboveY) && !this.isBlocked(cell.x, aboveY)) {
      const aboveCell = this.tempCells.get(this.getKey(cell.x, aboveY))
      const aboveAmount = aboveCell ? aboveCell.amount : 0
      const canReceive = MAX_WATER - aboveAmount

      if (canReceive > MIN_WATER) {
        const toTransfer = Math.min(remaining, canReceive, FLOW_SPEED * 0.7)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, cell.x, aboveY, toTransfer, 'steam')
          remaining -= toTransfer
        }
      }
    }

    const leftX = cell.x - 1
    const rightX = cell.x + 1

    if (remaining > MIN_WATER) {
      const canGoLeft = this.isValid(leftX, cell.y) && !this.isBlocked(leftX, cell.y)
      const canGoRight = this.isValid(rightX, cell.y) && !this.isBlocked(rightX, cell.y)

      if (canGoLeft && canGoRight) {
        const toTransfer = Math.min(remaining * 0.3, SIDE_FLOW_SPEED * 0.4)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, leftX, cell.y, toTransfer, 'steam')
          this.transferWater(tempCell, cell.x, cell.y, rightX, cell.y, toTransfer, 'steam')
          remaining -= toTransfer * 2
        }
      } else if (canGoLeft) {
        const toTransfer = Math.min(remaining * 0.5, SIDE_FLOW_SPEED * 0.5)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, leftX, cell.y, toTransfer, 'steam')
          remaining -= toTransfer
        }
      } else if (canGoRight) {
        const toTransfer = Math.min(remaining * 0.5, SIDE_FLOW_SPEED * 0.5)
        if (toTransfer > MIN_WATER) {
          this.transferWater(tempCell, cell.x, cell.y, rightX, cell.y, toTransfer, 'steam')
          remaining -= toTransfer
        }
      }
    }

    remaining -= 0.01
    tempCell.amount = Math.max(remaining, 0)
  }

  private transferWater(
    sourceCell: FluidCell,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    amount: number,
    forceType?: 'clean' | 'poison' | 'steam'
  ) {
    if (amount <= MIN_WATER) return

    sourceCell.amount -= amount

    const targetKey = this.getKey(toX, toY)
    const targetCell = this.tempCells.get(targetKey)

    const waterType = forceType || sourceCell.type

    if (targetCell) {
      const newAmount = Math.min(targetCell.amount + amount, MAX_WATER)
      targetCell.amount = newAmount
      
      if (waterType === 'poison' || (waterType === 'clean' && targetCell.type === 'poison')) {
        targetCell.type = 'poison'
      } else if (waterType === 'steam') {
        targetCell.type = 'steam'
      }
    } else {
      const newCell: FluidCell = {
        x: toX,
        y: toY,
        amount: Math.min(amount, MAX_WATER),
        type: waterType
      }
      this.tempCells.set(targetKey, newCell)
    }
  }

  reset() {
    this.cells.clear()
    this.tempCells.clear()
  }
}