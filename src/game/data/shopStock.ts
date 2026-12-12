import type { HeldItemId, ItemId } from '../types'
import { HELD_SHOP_STOCK, HELD_SHOP_STOCK_BASIC, HELD_SHOP_STOCK_EMBER } from './heldItems'
import { SHOP_STOCK_EMBER, SHOP_STOCK_SUMMIT, SHOP_STOCK_TIDE, SHOP_STOCK_WILLOW } from './items'

/**
 * A town's shop stock. The clerk script runs inside the shop interior, so the
 * interior map id selects the tier: shop = Willow, shop2 = Ember, shop3 =
 * Tidehollow. Town ids are accepted too, which keeps the mapping easy to read.
 */
export function shopStockFor(mapId: string): [ItemId[], HeldItemId[]] {
  if (mapId === 'shop' || mapId === 'willow') return [SHOP_STOCK_WILLOW, HELD_SHOP_STOCK_BASIC]
  if (mapId === 'shop2' || mapId === 'ember') return [SHOP_STOCK_EMBER, HELD_SHOP_STOCK_EMBER]
  if (mapId === 'shop4' || mapId === 'summit') return [SHOP_STOCK_SUMMIT, HELD_SHOP_STOCK]
  return [SHOP_STOCK_TIDE, HELD_SHOP_STOCK]
}
