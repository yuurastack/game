export type SwipeDirection = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN'
type SwipeHandler = (dir: SwipeDirection) => void
type TapHandler = () => void

export class InputSystem {
  private swipeHandlers: SwipeHandler[] = []
  private tapHandlers: TapHandler[] = []
  private touchStart: { x: number; y: number } | null = null
  private readonly SWIPE_THRESHOLD = 40

  private onKeyDown: (e: KeyboardEvent) => void
  private onTouchStart: (e: TouchEvent) => void
  private onTouchEnd: (e: TouchEvent) => void

  constructor(private readonly element: HTMLElement) {
    this.onKeyDown = this.handleKeyDown.bind(this)
    this.onTouchStart = this.handleTouchStart.bind(this)
    this.onTouchEnd = this.handleTouchEnd.bind(this)

    window.addEventListener('keydown', this.onKeyDown)
    element.addEventListener('touchstart', this.onTouchStart, { passive: true })
    element.addEventListener('touchend', this.onTouchEnd, { passive: true })
  }

  onSwipe(fn: SwipeHandler): () => void {
    this.swipeHandlers.push(fn)
    return () => { this.swipeHandlers = this.swipeHandlers.filter(h => h !== fn) }
  }

  onTap(fn: TapHandler): () => void {
    this.tapHandlers.push(fn)
    return () => { this.tapHandlers = this.tapHandlers.filter(h => h !== fn) }
  }

  private emit(dir: SwipeDirection): void {
    this.swipeHandlers.forEach(fn => fn(dir))
  }

  private handleKeyDown(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowLeft': this.emit('LEFT'); break
      case 'ArrowRight': this.emit('RIGHT'); break
      case 'ArrowUp': case ' ': this.emit('UP'); break
      case 'ArrowDown': this.emit('DOWN'); break
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    const t = e.touches[0]
    if (t) this.touchStart = { x: t.clientX, y: t.clientY }
  }

  private handleTouchEnd(e: TouchEvent): void {
    if (!this.touchStart) return
    const t = e.changedTouches[0]
    if (!t) return

    const dx = t.clientX - this.touchStart.x
    const dy = t.clientY - this.touchStart.y
    this.touchStart = null

    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)

    if (absDx < this.SWIPE_THRESHOLD && absDy < this.SWIPE_THRESHOLD) {
      this.tapHandlers.forEach(fn => fn())
      return
    }

    if (absDx > absDy) {
      this.emit(dx > 0 ? 'RIGHT' : 'LEFT')
    } else {
      this.emit(dy > 0 ? 'DOWN' : 'UP')
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    this.element.removeEventListener('touchstart', this.onTouchStart)
    this.element.removeEventListener('touchend', this.onTouchEnd)
    this.swipeHandlers = []
    this.tapHandlers = []
  }
}
