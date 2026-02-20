const { createClient } = require('bedrock-protocol')

class UltimateBedrockBot {
  constructor(config) {
    this.config = config
    this.bot = null
    this.runtimeId = 0n
    this.position = { x: 0, y: 0, z: 0 }
    this.spawnPoint = { x: 0, y: 0, z: 0 } // نقطة العودة للأمان
    this.yaw = 0
    this.pitch = 0
    this.loopTimer = null
    this.reconnectAttempts = 0
    this.lastPacketTime = Date.now()
  }

  log(msg) {
    const time = new Date().toLocaleTimeString()
    console.log(`[${time}] 🤖 ${msg}`)
  }

  connect() {
    this.log("جاري محاولة الاتصال بالسيرفر...")
    this.bot = createClient({
      host: this.config.host,
      port: this.config.port,
      username: this.config.username,
      offline: false,
      version: "1.21.2" // إصدار البروتوكول المستقر لـ 1.26
    })

    this.registerEvents()
  }

  registerEvents() {
    this.bot.on('start_game', (packet) => {
      this.log("✅ تم اختراق حاجز السيرفر والدخول بنجاح!")
      this.runtimeId = packet.runtime_id
      this.spawnPoint = {
        x: packet.player_position.x,
        y: packet.player_position.y,
        z: packet.player_position.z
      }
      this.position = { ...this.spawnPoint }
      this.reconnectAttempts = 0
      this.startMainLoop()
    })

    this.bot.on('move_player', (packet) => {
      if (packet.runtime_id === this.runtimeId) {
        // تحديث الإحداثيات إذا دفعك لاعب أو نقلت أدارياً (Anti-Desync)
        this.position = packet.position
        this.yaw = packet.yaw
        this.pitch = packet.pitch
      }
      this.lastPacketTime = Date.now()
    })

    this.bot.on('disconnect', (reason) => this.handleDisconnect(reason))
    
    this.bot.on('error', (err) => {
      this.log(`⚠️ خطأ تقني: ${err.message}`)
    })
  }

  handleDisconnect(packet) {
    this.log(`🔌 انقطع الاتصال! السبب: ${packet?.reason || 'غير معروف'}`)
    if (this.loopTimer) clearTimeout(this.loopTimer)

    const delay = Math.min(60000, 5000 * ++this.reconnectAttempts)
    this.log(`⏳ إعادة المحاولة رقم ${this.reconnectAttempts} بعد ${delay / 1000} ثانية...`)
    setTimeout(() => this.connect(), delay)
  }

  // إرسال الحزم بتنسيق موحد
  sendMove(pos, onGround = true) {
    try {
      this.bot.queue('move_player', {
        runtime_id: this.runtimeId,
        position: pos,
        pitch: this.pitch,
        yaw: this.yaw,
        head_yaw: this.yaw,
        mode: 0,
        on_ground: onGround,
        ridden_runtime_id: 0n,
        teleport: false
      })
    } catch (e) {}
  }

  startMainLoop() {
    const loop = () => {
      try {
        this.healthCheck()
        this.executeRandomSuperAction()
      } catch (err) {
        this.log("❌ خطأ في الحلقة: " + err.message)
      }

      // توقيت عشوائي جداً بين 4 و 12 ثانية لتجنب كشف التكرار
      this.loopTimer = setTimeout(loop, this.random(4000, 12000))
    }
    loop()
  }

  healthCheck() {
    // إذا لم تصل حزم من السيرفر لمدة دقيقتين، أعد التشغيل
    if (Date.now() - this.lastPacketTime > 120000) {
      this.log("⚠️ السيرفر يبدو متوقفاً، جاري إعادة التشغيل...")
      this.bot.terminate()
    }
  }

  executeRandomSuperAction() {
    const actions = [
      this.lookAround.bind(this),
      this.swingArm.bind(this),
      this.miniJump.bind(this),
      this.stealthMove.bind(this),
      this.resetToSpawn.bind(this)
    ]

    const randomAction = actions[Math.floor(Math.random() * actions.length)]
    randomAction()
  }

  // --- الأفعال الخارقة (Super Actions) ---

  lookAround() {
    this.yaw = (this.yaw + this.random(-30, 30)) % 360
    this.pitch = Math.max(-20, Math.min(20, this.pitch + this.random(-10, 10)))
    this.sendMove(this.position, true)
    this.log("👀 التفات طبيعي")
  }

  swingArm() {
    this.bot.queue('animate', { action_id: 1, runtime_id: this.runtimeId })
    this.log("👋 ضربة هواء")
  }

  miniJump() {
    // قفزة فيزيائية كاملة
    this.sendMove({ ...this.position, y: this.position.y + 0.42 }, false)
    setTimeout(() => {
      this.sendMove(this.position, true)
      this.log("🚀 قفزة احترافية")
    }, 400)
  }

  stealthMove() {
    // تحرك اتجاهي ذكي للأمام بناءً على زاوية النظر
    const rad = (this.yaw * Math.PI) / 180
    const dist = 0.2
    const movePos = {
      x: this.position.x + Math.cos(rad) * dist,
      y: this.position.y,
      z: this.position.z + Math.sin(rad) * dist
    }
    this.sendMove(movePos, true)
    // العودة بعد قليل لضمان الثبات
    setTimeout(() => this.sendMove(this.position, true), 800)
    this.log("🏃 خطوة مخفية")
  }

  resetToSpawn() {
    // ضمان بقاء البوت في منطقة السباون للأبد
    this.position = { ...this.spawnPoint }
    this.sendMove(this.position, true)
    this.log("📍 العودة لنقطة الأمان")
  }

  random(min, max) { return Math.random() * (max - min) + min }
}

// تشغيل النظام الخارق
const myBot = new UltimateBedrockBot({
  host: "legendsramadancraft.falixsrv.me",
  port: 24861,
  username: "AFK_Ghost_Bot"
})

myBot.connect()