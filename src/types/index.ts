export interface Position {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export type CellType = 'empty' | 'dirt' | 'rock' | 'water' | 'poison' | 'steam' | 'bathtub' | 'spout'

export interface Cell {
  type: CellType
  x: number
  y: number
  isEditable: boolean
}

export interface WaterParticle {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  type: 'clean' | 'poison' | 'steam'
  active: boolean
}

export interface Level {
  id: number
  name: string
  gridWidth: number
  gridHeight: number
  cellSize: number
  spoutPosition: Position
  bathtubPosition: Position
  dirtCells: Position[]
  rockCells: Position[]
  poisonCells: Position[]
  steamCells: Position[]
  requiredWater: number
  unlocked: boolean
  completed: boolean
  stars: number
}

export interface GameState {
  currentLevel: number
  gamePhase: 'start' | 'levelSelect' | 'playing' | 'paused' | 'victory' | 'defeat'
  waterCollected: number
  waterRequired: number
  isDigging: boolean
  digRadius: number
}

export interface DigEvent {
  x: number
  y: number
  radius: number
}