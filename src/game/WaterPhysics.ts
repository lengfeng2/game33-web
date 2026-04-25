import type { WaterParticle, Position } from '@/types'
import { TerrainGrid } from './TerrainGrid'

export class WaterPhysics {
  private particles: Map<number, WaterParticle> = new Map()
  private nextParticleId: number = 1
  private terrainGrid: TerrainGrid | null = null
  private gravity: number = 0.3
  private maxSpeed: number = 8
  private particleRadius: number = 8

  init(terrainGrid: TerrainGrid) {
    this.terrainGrid = terrainGrid
    this.particles.clear()
    this.nextParticleId = 1
  }

  createParticle(x: number, y: number, type: 'clean' | 'poison' | 'steam' = 'clean'): WaterParticle {
    const particle: WaterParticle = {
      id: this.nextParticleId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 2,
      vy: type === 'steam' ? -Math.random() * 2 : 0,
      type,
      active: true
    }
    this.particles.set(particle.id, particle)
    return particle
  }

  getParticles(): WaterParticle[] {
    return Array.from(this.particles.values()).filter(p => p.active)
  }

  update(deltaTime: number) {
    if (!this.terrainGrid) return

    const particles = this.getParticles()
    
    for (const particle of particles) {
      if (!particle.active) continue

      if (particle.type === 'steam') {
        particle.vy -= 0.1
        particle.vy = Math.max(particle.vy, -4)
      } else {
        particle.vy += this.gravity
      }

      particle.vx *= 0.98
      particle.vy *= 0.98

      const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy)
      if (speed > this.maxSpeed) {
        particle.vx = (particle.vx / speed) * this.maxSpeed
        particle.vy = (particle.vy / speed) * this.maxSpeed
      }

      const steps = Math.ceil(Math.max(Math.abs(particle.vx), Math.abs(particle.vy)) / 4)
      const stepX = particle.vx / steps
      const stepY = particle.vy / steps

      for (let i = 0; i < steps; i++) {
        const nextX = particle.x + stepX
        const nextY = particle.y + stepY

        if (this.checkTerrainCollision(nextX, nextY, particle.type)) {
          if (!this.checkTerrainCollision(nextX, particle.y, particle.type)) {
            particle.x = nextX
            particle.vx = -particle.vx * 0.3
          } else if (!this.checkTerrainCollision(particle.x, nextY, particle.type)) {
            particle.y = nextY
            particle.vy = -particle.vy * 0.1
          } else {
            particle.vx = 0
            particle.vy = 0
          }
        } else {
          particle.x = nextX
          particle.y = nextY
        }
      }

      this.checkBoundary(particle)
      this.checkSpecialCells(particle)
    }

    this.checkParticleCollisions()
  }

  private checkTerrainCollision(x: number, y: number, type: string): boolean {
    if (!this.terrainGrid) return false

    const cellSize = this.terrainGrid.getCellSize()
    const gridX = Math.floor(x / cellSize)
    const gridY = Math.floor(y / cellSize)

    const directions = [
      { dx: 0, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 }
    ]

    for (const dir of directions) {
      const cell = this.terrainGrid.getCell(gridX + dir.dx, gridY + dir.dy)
      if (cell) {
        if (cell.type === 'rock' || cell.type === 'dirt') {
          const cellCenterX = (gridX + dir.dx) * cellSize + cellSize / 2
          const cellCenterY = (gridY + dir.dy) * cellSize + cellSize / 2
          const dist = Math.sqrt((x - cellCenterX) ** 2 + (y - cellCenterY) ** 2)
          if (dist < cellSize / 2 + this.particleRadius / 2) {
            return true
          }
        }
      }
    }

    return false
  }

  private checkBoundary(particle: WaterParticle) {
    if (!this.terrainGrid) return

    const width = this.terrainGrid.getWidth() * this.terrainGrid.getCellSize()
    const height = this.terrainGrid.getHeight() * this.terrainGrid.getCellSize()

    if (particle.x < this.particleRadius) {
      particle.x = this.particleRadius
      particle.vx = -particle.vx * 0.5
    }
    if (particle.x > width - this.particleRadius) {
      particle.x = width - this.particleRadius
      particle.vx = -particle.vx * 0.5
    }
    if (particle.y < this.particleRadius) {
      particle.y = this.particleRadius
      particle.vy = Math.abs(particle.vy) * 0.5
    }

    if (particle.y > height + 50) {
      particle.active = false
    }
  }

  private checkSpecialCells(particle: WaterParticle) {
    if (!this.terrainGrid) return

    const cellSize = this.terrainGrid.getCellSize()
    const gridX = Math.floor(particle.x / cellSize)
    const gridY = Math.floor(particle.y / cellSize)

    const cell = this.terrainGrid.getCell(gridX, gridY)
    if (!cell) return

    if (cell.type === 'poison' && particle.type === 'clean') {
      particle.type = 'poison'
    }

    if (cell.type === 'steam' && particle.type === 'clean') {
      particle.type = 'steam'
      particle.vy = -3
    }
  }

  private checkParticleCollisions() {
    const particles = this.getParticles()
    
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const p1 = particles[i]
        const p2 = particles[j]
        
        if (!p1.active || !p2.active) continue

        const dx = p2.x - p1.x
        const dy = p2.y - p1.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const minDist = this.particleRadius * 2

        if (dist < minDist && dist > 0) {
          const overlap = minDist - dist
          const nx = dx / dist
          const ny = dy / dist

          p1.x -= nx * overlap * 0.5
          p1.y -= ny * overlap * 0.5
          p2.x += nx * overlap * 0.5
          p2.y += ny * overlap * 0.5

          const dvx = p1.vx - p2.vx
          const dvy = p1.vy - p2.vy
          const dvn = dvx * nx + dvy * ny

          if (dvn > 0) {
            p1.vx -= dvn * nx * 0.5
            p1.vy -= dvn * ny * 0.5
            p2.vx += dvn * nx * 0.5
            p2.vy += dvn * ny * 0.5
          }
        }
      }
    }
  }

  isParticleInBathtub(particle: WaterParticle, bathtubPos: Position): boolean {
    if (!this.terrainGrid) return false

    const cellSize = this.terrainGrid.getCellSize()
    const bathtubCenterX = bathtubPos.x * cellSize + cellSize / 2
    const bathtubCenterY = bathtubPos.y * cellSize + cellSize / 2

    const dist = Math.sqrt((particle.x - bathtubCenterX) ** 2 + (particle.y - bathtubCenterY) ** 2)
    return dist < cellSize / 2
  }

  removeParticle(id: number) {
    const particle = this.particles.get(id)
    if (particle) {
      particle.active = false
    }
  }

  reset() {
    this.particles.clear()
    this.nextParticleId = 1
  }
}