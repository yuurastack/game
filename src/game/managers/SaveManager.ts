const SAVE_KEY = 'stella_rush_save'

export interface SaveData {
  coins: number
  gems: number
  highScore: number
  totalRuns: number
  playerLevel: number
  xp: number
  unlockedCharacters: string[]     // character ids
  equippedCharacter: string
  unlockedSkins: string[]          // skin preset ids
  equippedSkin: string             // per character: 'hana:summer'
  wardrobe: Record<string, Record<string, string>>  // charId → slot → itemId
  dailyMissions: Record<string, number>
  lastLoginDate: string
  consecutiveLoginDays: number
}

const DEFAULT_SAVE: SaveData = {
  coins: 0,
  gems: 0,
  highScore: 0,
  totalRuns: 0,
  playerLevel: 1,
  xp: 0,
  unlockedCharacters: ['hana'],
  equippedCharacter: 'hana',
  unlockedSkins: [],
  equippedSkin: '',
  wardrobe: {},
  dailyMissions: {},
  lastLoginDate: '',
  consecutiveLoginDays: 0,
}

export class SaveManager {
  private data: SaveData = { ...DEFAULT_SAVE }

  load(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (raw) {
        this.data = { ...DEFAULT_SAVE, ...JSON.parse(raw) }
      }
      this.checkDailyLogin()
    } catch {
      this.data = { ...DEFAULT_SAVE }
    }
  }

  save(): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.data))
  }

  get<K extends keyof SaveData>(key: K): SaveData[K] {
    return this.data[key]
  }

  set<K extends keyof SaveData>(key: K, value: SaveData[K]): void {
    this.data[key] = value
    this.save()
  }

  addCoins(amount: number): void {
    this.data.coins += amount
    this.save()
  }

  addGems(amount: number): void {
    this.data.gems += amount
    this.save()
  }

  spendGems(amount: number): boolean {
    if (this.data.gems < amount) return false
    this.data.gems -= amount
    this.save()
    return true
  }

  unlockCharacter(id: string): void {
    if (!this.data.unlockedCharacters.includes(id)) {
      this.data.unlockedCharacters.push(id)
      this.save()
    }
  }

  isCharacterUnlocked(id: string): boolean {
    return this.data.unlockedCharacters.includes(id)
  }

  setWardrobeSlot(charId: string, slot: string, itemId: string): void {
    if (!this.data.wardrobe[charId]) this.data.wardrobe[charId] = {}
    this.data.wardrobe[charId][slot] = itemId
    this.save()
  }

  getWardrobeSlot(charId: string, slot: string): string | null {
    return this.data.wardrobe[charId]?.[slot] ?? null
  }

  private checkDailyLogin(): void {
    const today = new Date().toDateString()
    if (this.data.lastLoginDate === today) return

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    if (this.data.lastLoginDate === yesterday.toDateString()) {
      this.data.consecutiveLoginDays++
    } else {
      this.data.consecutiveLoginDays = 1
    }

    this.data.lastLoginDate = today
    const bonus = Math.min(50 + this.data.consecutiveLoginDays * 10, 200)
    this.data.coins += bonus
    this.save()
  }
}
