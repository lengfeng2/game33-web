import type { WaterParticle, Position } from '@/types'
import { TerrainGrid } from './TerrainGrid'

export class WaterPhysics {
  private particles: Map<number, WaterParticle> = new Map()
  private nextParticleId: number = 1
  private terrainGrid: TerrainGrid | null = null
  private gravity: number = 0.4
  private maxSpeed: number = 10
  private particleRadius: number = 6
  private friction: number = 0.92
  private airFriction: number = 0.99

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
      vx: (Math.random() - 0.5) * 1.5,
      vy: type === 'steam' ? -2 - Math.random() * 2 : 0,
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
        particle.vy -= 0.15
        particle.vy = Math.max(particle.vy, -5)
        particle.vx *= 0.98
        particle.vy *= 0.98
      } else {
        particle.vy += this.gravity
      }

      const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy)
      if (speed > this.maxSpeed) {
        particle.vx = (particle.vx / speed) * this.maxSpeed
        particle.vy = (particle.vy / speed) * this.maxSpeed
      }

      this.moveParticleWithCollision(particle)
      this.checkSpecialCellInteraction(particle)
      this.checkBoundary(particle)
    }

    this.checkParticleCollisions()
  }

  private moveParticleWithCollision(particle: WaterParticle) {
    if (!this.terrainGrid) return

    const cellSize = this.terrainGrid.getCellSize()
    
    let steps = Math.ceil(Math.max(Math.abs(particle.vx), Math.abs(particle.vy)) / (cellSize * 0.3))
    steps = Math.max(steps, 2)
    steps = Math.min(steps, 8)
    
    const stepX = particle.vx / steps
    const stepY = particle.vy / steps

    for (let i = 0; i < steps; i++) {
      const nextX = particle.x + stepX
      const nextY = particle.y + stepY

      const isOnGround = this.isParticleOnGround(particle)
      
      const willCollide = this.checkGridCollision(nextX, nextY)
      
      if (willCollide) {
        const canMoveX = !this.checkGridCollision(nextX, particle.y)
        const canMoveY = !this.checkGridCollision(particle.x, nextY)
        
        if (canMoveX) {
          particle.x = nextX
          particle.vx = -particle.vx * 0.3
        } else if (canMoveY) {
          particle.y = nextY
          if (particle.vy > 0) {
            particle.vy = 0
            particle.vx *= this.friction
          } else {
            particle.vy = -particle.vy * 0.2
          }
        } else {
          particle.vx = 0
          particle.vy = 0
        }
      } else {
        particle.x = nextX
        particle.y = nextY
        
        if (!isOnGround && particle.type !== 'steam') {
          particle.vx *= this.airFriction
        }
      }

      this.tryFlowDown(particle)
      this.tryFlowSideways(particle)
    }
  }

  private checkGridCollision(x: number, y: number): boolean {
    if (!this.terrainGrid) return false

    const cellSize = this.terrainGrid.getCellSize()
    
    const checkPoints = [
      { dx: 0, dy: 0 },
      { dx: -this.particleRadius * 0.7, dy: 0 },
      { dx: this.particleRadius * 0.7, dy: 0 },
      { dx: 0, dy: -this.particleRadius * 0.7 },
      { dx: 0, dy: this.particleRadius * 0.7 },
    ]

    for (const point of checkPoints) {
      const gridX = Math.floor((x + point.dx) / cellSize)
      const gridY = Math.floor((y + point.dy) / cellSize)
      
      const cell = this.terrainGrid.getCell(gridX, gridY)
      if (cell && (cell.type === 'rock' || cell.type === 'dirt')) {
        return true
      }
    }

    return false
  }

  private isParticleOnGround(particle: WaterParticle): boolean {
    if (!this.terrainGrid) return false

    const cellSize = this.terrainGrid.getCellSize()
    const gridX = Math.floor(particle.x / cellSize)
    const gridYBelow = Math.floor((particle.y + this.particleRadius + 2) / cellSize)

    const cellBelow = this.terrainGrid.getCell(gridX, gridYBelow)
    return cellBelow ? (cellBelow.type === 'rock' || cellBelow.type === 'dirt') : false
  }

  private tryFlowDown(particle: WaterParticle) {
    if (!this.terrainGrid || particle.type === 'steam') return

    const cellSize = this.terrainGrid.getCellSize()
    
    if (Math.abs(particle.vy) < 0.5 && Math.abs(particle.vx) < 0.3) {
      const gridX = Math.floor(particle.x / cellSize)
      const gridY = Math.floor(particle.y / cellSize)
      
      const belowCell = this.terrainGrid.getCell(gridX, gridY + 1)
      if (belowCell && belowCell.type === 'empty') {
        particle.vy += 0.2
      }
    }
  }

  private tryFlowSideways(particle: WaterParticle) {
    if (!this.terrainGrid || particle.type === 'steam') return

    const cellSize = this.terrainGrid.getCellSize()
    
    if (this.isParticleOnGround(particle) && Math.abs(particle.vx) < 0.2) {
      const gridX = Math.floor(particle.x / cellSize)
      const gridY = Math.floor(particle.y / cellSize)
      
      const leftDownCell = this.terrainGrid.getCell(gridX - 1, gridY + 1)
      const rightDownCell = this.terrainGrid.getCell(gridX + 1, gridY + 1)
      
      const leftCell = this.terrainGrid.getCell(gridX - 1, gridY)
      const rightCell = this.terrainGrid.getCell(gridX + 1, gridY)

      const canFlowLeft = leftDownCell?.type === 'empty' && leftCell?.type === 'empty'
      const canFlowRight = rightDownCell?.type === 'empty' && rightCell?.type === 'empty'

      if (canFlowLeft && canFlowRight) {
        particle.vx = (Math.random() - 0.5) * 0.8
      } else if (canFlowLeft) {
        particle.vx = -0.5 - Math.random() * 0.3
      } else if (canFlowRight) {
        particle.vx = 0.5 + Math.random() * 0.3
      }
    }
  }

  private checkSpecialCellInteraction(particle: WaterParticle) {
    if (!this.terrainGrid) return

    const cellSize = this.terrainGrid.getCellSize()
    
    const checkPoints = [
      { x: particle.x, y: particle.y },
      { x: particle.x - this.particleRadius * 0.5, y: particle.y },
      { x: particle.x + this.particleRadius * 0.5, y: particle.y },
      { x: particle.x, y: particle.y - this.particleRadius * 0.5 },
      { x: particle.x, y: particle.y + this.particleRadius * 0.5 },
    ]

    for (const point of checkPoints) {
      const gridX = Math.floor(point.x / cellSize)
      const gridY = Math.floor(point.y / cellSize)
      
      const cell = this.terrainGrid.getCell(gridX, gridY)
      if (!cell) continue

      if (cell.type === 'poison' && particle.type === 'clean') {
        particle.type = 'poison'
        particle.vy = Math.min(particle.vy, 2)
      }

      if (cell.type === 'steam' && particle.type === 'clean') {
        particle.type = 'steam'
        particle.vy = -4 - Math.random() * 2
        particle.vx += (Math.random() - 0.5) * 2
      }
    }
  }

  private checkBoundary(particle: WaterParticle) {
    if (!this.terrainGrid) return

    const width = this.terrainGrid.getWidth() * this.terrainGrid.getCellSize()
    const height = this.terrainGrid.getHeight() * this.terrainGrid.getCellSize()

    if (particle.x < this.particleRadius) {
      particle.x = this.particleRadius
      particle.vx = Math.abs(particle.vx) * 0.5
    }
    if (particle.x > width - this.particleRadius) {
      particle.x = width - this.particleRadius
      particle.vx = -Math.abs(particle.vx) * 0.5
    }
    if (particle.y < this.particleRadius) {
      particle.y = this.particleRadius
      if (particle.type !== 'steam') {
        particle.vy = Math.abs(particle.vy) * 0.5
      }
    }

    if (particle.y > height + 100) {
      particle.active = false
    }
  }

  private checkParticleCollisions() {
    const particles = this.getParticles()
    
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const p1 = particles[i]
        const p2 = particles[j]
        
        if (!p1.active || !p2.active) continue
        if (p1.type !== p2.type) continue

        const dx = p2.x - p1.x
        const dy = p2.y - p1.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const minDist = this.particleRadius * 2 * 0.8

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
            p1.vx -= dvn * nx * 0.3
            p1.vy -= dvn * ny * 0.3
            p2.vx += dvn * nx * 0.3
            p2.vy += dvn * ny * 0.3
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
    return dist < cellSize * 0.6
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