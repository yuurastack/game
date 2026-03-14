export const enum GameStateId {
  LOADING = 'LOADING',
  MENU = 'MENU',
  CHARACTER = 'CHARACTER',   // Pantalla MOMO / wardrobe
  PLAYING = 'PLAYING',
  DEAD = 'DEAD',
  RESULT = 'RESULT',
  SHOP = 'SHOP',
  LEADERBOARD = 'LEADERBOARD',
}

type StateListener = (prev: GameStateId, next: GameStateId) => void

export class GameState {
  private _current: GameStateId = GameStateId.LOADING
  private listeners: StateListener[] = []

  get current(): GameStateId {
    return this._current
  }

  transition(next: GameStateId): void {
    if (this._current === next) return
    const prev = this._current
    this._current = next
    this.listeners.forEach(fn => fn(prev, next))
  }

  onChange(fn: StateListener): () => void {
    this.listeners.push(fn)
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn)
    }
  }

  is(state: GameStateId): boolean {
    return this._current === state
  }
}
