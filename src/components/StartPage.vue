<template>
  <div class="page-container fade-in">
    <div class="crocodile-icon animation-bounce">🐊</div>
    <h1 class="page-title">小鳄鱼爱洗澡</h1>
    <p class="subtitle">引导清水流入浴缸，帮助小鳄鱼洗澡吧！</p>
    
    <div class="button-group">
      <button class="btn btn-primary" @click="goToLevels">
        🎮 开始游戏
      </button>
    </div>
    
    <div class="instructions">
      <h3>游戏说明：</h3>
      <ul>
        <li>🖱️ 用鼠标拖动挖掘泥土</li>
        <li>💧 引导清水流入浴缸</li>
        <li>☠️ 避开毒液（绿色）</li>
        <li>💨 小心蒸汽（白色）</li>
        <li>🧱 岩石无法挖掘</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function goToLevels() {
  router.push('/levels')
}
</script>

<style scoped>
.subtitle {
  color: #fff;
  font-size: 1.2rem;
  margin-bottom: 2rem;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
}

.button-group {
  margin-bottom: 3rem;
}

.instructions {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 15px;
  padding: 25px 40px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.instructions h3 {
  color: #667eea;
  margin-bottom: 15px;
  font-size: 1.3rem;
}

.instructions ul {
  list-style: none;
  padding: 0;
}

.instructions li {
  color: #555;
  font-size: 1rem;
  margin: 10px 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>