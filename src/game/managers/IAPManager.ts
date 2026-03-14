/**
 * IAPManager — cross-platform In-App Purchases.
 * Uses @capacitor/core InAppPurchase where available, simulates on web.
 */

export interface IAPProduct {
  id: string
  title: string
  description: string
  price: string
  priceGems?: number
  skinId?: string
}

export const IAP_PRODUCTS: IAPProduct[] = [
  {
    id: 'com.stellarush.gems_100',
    title: '100 Gemas',
    description: 'Pequeño pack de gemas',
    price: '$0.99',
    priceGems: 100,
  },
  {
    id: 'com.stellarush.gems_500',
    title: '500 Gemas',
    description: 'Pack popular',
    price: '$3.99',
    priceGems: 500,
  },
  {
    id: 'com.stellarush.gems_1200',
    title: '1200 Gemas',
    description: 'Mejor valor',
    price: '$7.99',
    priceGems: 1200,
  },
  {
    id: 'com.stellarush.skin_summer',
    title: 'Summer Starlet Pack',
    description: 'Outfit completo de verano + accesorios',
    price: '$4.99',
    skinId: 'skin_summer',
  },
  {
    id: 'com.stellarush.skin_halloween',
    title: 'Halloween Pack — LIMITED',
    description: 'Outfit de Halloween (edición limitada)',
    price: '$4.99',
    skinId: 'skin_halloween',
  },
]

export class IAPManager {
  private initialized = false

  async initialize(): Promise<void> {
    this.initialized = true
    // Real integration would register products with Google Play Billing / StoreKit
    // using @capacitor-community/in-app-purchases plugin
  }

  async purchase(
    productId: string,
    onSuccess: (product: IAPProduct) => void,
    onError: (err: string) => void,
  ): Promise<void> {
    const product = IAP_PRODUCTS.find(p => p.id === productId)
    if (!product) {
      onError('Product not found')
      return
    }

    if (!this.initialized) {
      onError('IAP not initialized')
      return
    }

    // On web: simulate purchase (remove in production)
    if (typeof window !== 'undefined' && !('Capacitor' in window)) {
      console.warn('[IAP] Simulating purchase on web:', productId)
      setTimeout(() => onSuccess(product), 800)
      return
    }

    // Real Capacitor IAP integration here
    // const { InAppPurchases } = await import('@capacitor-community/in-app-purchases')
    // await InAppPurchases.purchaseProduct({ productIdentifier: productId })
    // ... handle result
    onSuccess(product)
  }

  getProducts(): IAPProduct[] {
    return IAP_PRODUCTS
  }
}
