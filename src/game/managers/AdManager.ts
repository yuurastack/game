/**
 * AdManager — wraps @capacitor-community/admob for banner, interstitial, rewarded ads.
 * Falls back gracefully on web/desktop (dev mode).
 */

// Lazy import so it doesn't crash on web where Capacitor isn't available
let AdMob: typeof import('@capacitor-community/admob').AdMob | null = null

async function getAdMob() {
  if (AdMob) return AdMob
  try {
    const mod = await import('@capacitor-community/admob')
    AdMob = mod.AdMob
    return AdMob
  } catch {
    return null
  }
}

// Test Ad Unit IDs (replace with real ones for production)
const AD_UNITS = {
  android: {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
}

function getAdUnit(type: 'banner' | 'interstitial' | 'rewarded'): string {
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
  return isIos ? AD_UNITS.ios[type] : AD_UNITS.android[type]
}

export class AdManager {
  private rewardedRunsSinceAd = 0

  async initialize(): Promise<void> {
    const admob = await getAdMob()
    if (!admob) return
    await admob.initialize({ testingDevices: [], initializeForTesting: true })
  }

  async showBanner(): Promise<void> {
    const admob = await getAdMob()
    if (!admob) return
    await admob.showBanner({ adId: getAdUnit('banner'), position: 0 /* TOP */ })
  }

  async hideBanner(): Promise<void> {
    const admob = await getAdMob()
    if (!admob) return
    await admob.hideBanner()
  }

  /** Show interstitial every 3 completed runs */
  async maybeShowInterstitial(): Promise<void> {
    this.rewardedRunsSinceAd++
    if (this.rewardedRunsSinceAd < 3) return
    this.rewardedRunsSinceAd = 0

    const admob = await getAdMob()
    if (!admob) return

    try {
      await admob.prepareInterstitial({ adId: getAdUnit('interstitial') })
      await admob.showInterstitial()
    } catch {
      // Ad not ready, skip silently
    }
  }

  /**
   * Show rewarded video. Returns true if reward was granted.
   * On web (dev mode) returns true immediately (simulated).
   */
  async showRewarded(onReward: () => void): Promise<void> {
    const admob = await getAdMob()

    if (!admob) {
      // Dev fallback: simulate reward
      setTimeout(onReward, 500)
      return
    }

    try {
      await admob.prepareRewardVideoAd({ adId: getAdUnit('rewarded') })

      const { AdMobRewardItem } = await import('@capacitor-community/admob')
      void AdMobRewardItem // type-only

      admob.addListener('onRewardedVideoAdRewarded', () => {
        onReward()
      })

      await admob.showRewardVideoAd()
    } catch {
      // Ad failed, give reward anyway to not frustrate player
      onReward()
    }
  }
}
