import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PricingRule } from '../types';
import { generateWeeklyPriceAdjustment } from '../utils/pricing';

const mockPricingRules: PricingRule[] = [
  {
    id: 'pr1',
    scriptId: 's1',
    storeId: 'store1',
    basePrice: 168,
    maxCapacity: 7,
    priceAdjustment: 0,
    adjustmentReason: '供需平衡，无需调整',
    updatedAt: '2025-06-01T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 128,
    maxPrice: 238,
  },
  {
    id: 'pr2',
    scriptId: 's2',
    storeId: 'store1',
    basePrice: 198,
    maxCapacity: 8,
    priceAdjustment: 10,
    adjustmentReason: '历史预订率极高；当前热度较高',
    updatedAt: '2025-06-05T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 148,
    maxPrice: 298,
  },
  {
    id: 'pr3',
    scriptId: 's3',
    storeId: 'store2',
    basePrice: 128,
    maxCapacity: 6,
    priceAdjustment: -5,
    adjustmentReason: '历史预订率一般',
    updatedAt: '2025-06-03T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 88,
    maxPrice: 188,
  },
  {
    id: 'pr4',
    scriptId: 's4',
    storeId: 'store1',
    basePrice: 158,
    maxCapacity: 7,
    priceAdjustment: 5,
    adjustmentReason: '历史预订率较高',
    updatedAt: '2025-06-07T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 118,
    maxPrice: 228,
  },
  {
    id: 'pr5',
    scriptId: 's5',
    storeId: 'store2',
    basePrice: 138,
    maxCapacity: 6,
    priceAdjustment: -10,
    adjustmentReason: '历史预订率偏低；当前热度较低',
    updatedAt: '2025-06-04T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 98,
    maxPrice: 198,
  },
  {
    id: 'pr6',
    scriptId: 's6',
    storeId: 'store3',
    basePrice: 188,
    maxCapacity: 6,
    priceAdjustment: 15,
    adjustmentReason: '历史预订率极高；当前热度极高',
    updatedAt: '2025-06-06T08:00:00Z',
    updatedBy: 'm1',
    minPrice: 138,
    maxPrice: 288,
  },
];

interface PricingState {
  pricingRules: PricingRule[];
}

interface PricingActions {
  setPricingRule: (rule: Omit<PricingRule, 'id' | 'updatedAt'>) => void;
  updatePricingRule: (id: string, partial: Partial<PricingRule>) => void;
  applyDynamicPricing: (scriptId: string, bookingRate: number, popularity: number) => void;
  getPricingByScript: (scriptId: string) => PricingRule[];
  getAllPricingRules: () => PricingRule[];
}

export const usePricingStore = create<PricingState & PricingActions>()(
  persist(
    (set, get) => ({
      pricingRules: mockPricingRules,
      setPricingRule: (rule) => {
        const newRule: PricingRule = {
          ...rule,
          id: `pr${Date.now()}`,
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ pricingRules: [...state.pricingRules, newRule] }));
      },
      updatePricingRule: (id, partial) => {
        set((state) => ({
          pricingRules: state.pricingRules.map((r) =>
            r.id === id ? { ...r, ...partial, updatedAt: new Date().toISOString() } : r
          ),
        }));
      },
      applyDynamicPricing: (scriptId, bookingRate, popularity) => {
        const { adjustment, reason } = generateWeeklyPriceAdjustment(scriptId, bookingRate, popularity);
        set((state) => ({
          pricingRules: state.pricingRules.map((r) =>
            r.scriptId === scriptId
              ? {
                  ...r,
                  priceAdjustment: adjustment,
                  adjustmentReason: reason,
                  updatedAt: new Date().toISOString(),
                }
              : r
          ),
        }));
      },
      getPricingByScript: (scriptId) => get().pricingRules.filter((r) => r.scriptId === scriptId),
      getAllPricingRules: () => get().pricingRules,
    }),
    {
      name: 'mystery-pricing',
    }
  )
);
