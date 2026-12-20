import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';
import type { FoodItem, MealItemInput } from '@wholefood/core';

export interface PlateEntry extends MealItemInput {
  id: string;
  foodId: string;
  portionIndex?: number;
  grams?: number;
  count: number;
}

const STORAGE_KEY = 'nutriscope_plate_draft_v1';

let entries: PlateEntry[] = [];
let drawerOpen = false;
let hydrated = false;
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

function persist() {
  try {
    Taro.setStorageSync(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY);
    if (raw && typeof raw === 'string') {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        entries = parsed.filter(
          (item) => item && typeof item.foodId === 'string' && Number.isFinite(item.count) && item.count > 0,
        );
      }
    }
  } catch {
    entries = [];
  }
}

export function getPlateEntries(): PlateEntry[] {
  hydrate();
  return entries;
}

export function isPlateDrawerOpen(): boolean {
  return drawerOpen;
}

export function setPlateDrawerOpen(open: boolean) {
  if (drawerOpen === open) return;
  drawerOpen = open;
  notify();
}

export function addFoodToPlate(
  food: Pick<FoodItem, 'id' | 'portions'>,
  options?: { portionIndex?: number; grams?: number; count?: number },
) {
  hydrate();
  const usePortionIdx =
    options?.portionIndex !== undefined
      ? options.portionIndex
      : options?.grams === undefined && food.portions.length > 0
        ? 0
        : undefined;
  const grams = options?.grams;
  const delta = options?.count ?? 1;

  const existing = entries.find(
    (e) =>
      e.foodId === food.id &&
      e.portionIndex === usePortionIdx &&
      e.grams === grams,
  );

  if (existing) {
    existing.count = Math.round((existing.count + delta) * 100) / 100;
    entries = [...entries];
  } else {
    entries = [
      ...entries,
      {
        id: `${food.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        foodId: food.id,
        portionIndex: usePortionIdx,
        grams: usePortionIdx !== undefined ? undefined : (grams ?? 100),
        count: delta,
      },
    ];
  }
  persist();
  notify();
}

export function updatePlateItem(
  entryId: string,
  patch: Partial<Pick<PlateEntry, 'portionIndex' | 'grams' | 'count'>>,
) {
  hydrate();
  entries = entries.map((item) => {
    if (item.id !== entryId) return item;
    const next: PlateEntry = { ...item, ...patch };
    if (patch.portionIndex !== undefined) {
      next.grams = undefined;
    } else if (patch.grams !== undefined) {
      next.portionIndex = undefined;
    }
    if (!Number.isFinite(next.count) || next.count <= 0) {
      next.count = 0.5;
    }
    return next;
  });
  persist();
  notify();
}

export function removePlateItem(entryId: string) {
  hydrate();
  entries = entries.filter((item) => item.id !== entryId);
  persist();
  if (entries.length === 0) {
    drawerOpen = false;
  }
  notify();
}

export function clearPlate() {
  entries = [];
  drawerOpen = false;
  persist();
  notify();
}

export function subscribePlate(listener: () => void): () => void {
  hydrate();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePlateStore() {
  const [state, setState] = useState(() => ({
    entries: getPlateEntries(),
    drawerOpen: isPlateDrawerOpen(),
  }));

  useEffect(() => {
    const onChange = () => {
      setState({
        entries: getPlateEntries(),
        drawerOpen: isPlateDrawerOpen(),
      });
    };
    onChange();
    return subscribePlate(onChange);
  }, []);

  return {
    entries: state.entries,
    drawerOpen: state.drawerOpen,
    openDrawer: () => setPlateDrawerOpen(true),
    closeDrawer: () => setPlateDrawerOpen(false),
    addFood: addFoodToPlate,
    updateItem: updatePlateItem,
    removeItem: removePlateItem,
    clear: clearPlate,
  };
}
