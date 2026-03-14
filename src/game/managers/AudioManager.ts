export class AudioManager {
  private ctx: AudioContext | null = null
  private musicSource: AudioBufferSourceNode | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private buffers = new Map<string, AudioBuffer>()

  private isMuted = false

  initialize(): void {
    this.ctx = new AudioContext()
    this.musicGain = this.ctx.createGain()
    this.sfxGain = this.ctx.createGain()
    this.musicGain.gain.value = 0.5
    this.sfxGain.gain.value = 0.8
    this.musicGain.connect(this.ctx.destination)
    this.sfxGain.connect(this.ctx.destination)
  }

  async loadSound(name: string, path: string): Promise<void> {
    if (!this.ctx) this.initialize()
    const resp = await fetch(path)
    const buffer = await resp.arrayBuffer()
    const decoded = await this.ctx!.decodeAudioData(buffer)
    this.buffers.set(name, decoded)
  }

  playMusic(name: string, loop = true): void {
    if (!this.ctx || !this.musicGain || this.isMuted) return
    const buf = this.buffers.get(name)
    if (!buf) return

    this.stopMusic()
    const source = this.ctx.createBufferSource()
    source.buffer = buf
    source.loop = loop
    source.connect(this.musicGain)
    source.start()
    this.musicSource = source
  }

  stopMusic(): void {
    if (this.musicSource) {
      this.musicSource.stop()
      this.musicSource = null
    }
  }

  playSfx(name: string): void {
    if (!this.ctx || !this.sfxGain || this.isMuted) return
    const buf = this.buffers.get(name)
    if (!buf) return

    const source = this.ctx.createBufferSource()
    source.buffer = buf
    source.connect(this.sfxGain)
    source.start()
  }

  toggleMute(): void {
    this.isMuted = !this.isMuted
  }

  resumeContext(): void {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume()
    }
  }
}
