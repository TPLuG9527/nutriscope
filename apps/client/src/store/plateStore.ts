import Taro from '@tarojs/taro';
import { useSyncExternalStore } from 'react';
import type { FoodItem, MealItemInput } from '@wholefood/core';

export interface PlateEntry extends MealItemInput {
  id: string;
  foodId: string;
  portionIndex?: number;
  grams?: number;
  count: number;
}

interface PlateSnapshot {
  entries: PlateEntry[];
  drawerOpen: boolean;
  idSet: Set<string>;
}

const STORAGE_KEY = 'nutriscope_plate_draft_v1';
let entries: PlateEntry[] = [];
let drawerOpen = false;
let hydrated = false;
let snapshot: PlateSnapshot = { entries, drawerOpen, idSet: new Set() };
const listeners = new Set<() => void>();

function rebuildSnapshot(rebuildIds = false) {
  snapshot = { entries, drawerOpen, idSet: rebuildIds ? new Set(entries.map((e) => e.foodId)) : snapshot.idSet };
  for (const fn of listeners) fn();
}

function persist() {
  try { Taro.setStorageSync(STORAGE_KEY, JSON.stringify(entries)); } catch { /* ignore quota errors */ }
}

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY);
    const parsed = raw && typeof raw === 'string' ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) {
      entries = parsed.filter((i) => i && typeof i.foodId === 'string' && Number.isFinite(i.count) && i.count > 0);
      snapshot = { entries, drawerOpen, idSet: new Set(entries.map((e) => e.foodId)) };
    }
  } catch { entries = []; }
}

export const getPlateEntries = (): PlateEntry[] => { hydrate(); return entries; };
export const isPlateDrawerOpen = (): boolean => drawerOpen;
export const openPlateDrawer = () => { if (!drawerOpen) { drawerOpen = true; rebuildSnapshot(); } };
export const closePlateDrawer = () => { if (drawerOpen) { drawerOpen = false; rebuildSnapshot(); } };

export function setPlateDrawerOpen(open: boolean) {
  if (drawerOpen === open) return;
  drawerOpen = open;
  rebuildSnapshot();
}

export function addFoodToPlate(
  food: Pick<FoodItem, 'id' | 'portions'>,
  options?: { portionIndex?: number; grams?: number; count?: number },
) {
  hydrate();
  const usePortionIdx = options?.portionIndex !== undefined
    ? options.portionIndex
    : options?.grams === undefined && food.portions.length > 0 ? 0 : undefined;
  const grams = options?.grams;
  const delta = options?.count ?? 1;
  const existing = entries.find((e) => e.foodId === food.id && e.portionIndex === usePortionIdx && e.grams === grams);
  if (existing) {
    existing.count = Math.round((existing.count + delta) * 100) / 100;
    entries = [...entries];
    persist();
    rebuildSnapshot(false);
  } else {
    entries = [...entries, {
      id: `${food.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      foodId: food.id, portionIndex: usePortionIdx,
      grams: usePortionIdx !== undefined ? undefined : (grams ?? 100), count: delta,
    }];
    persist();
    rebuildSnapshot(true);
  }
}

export function updatePlateItem(entryId: string, patch: Partial<Pick<PlateEntry, 'portionIndex' | 'grams' | 'count'>>) {
  hydrate();
  entries = entries.map((item) => {
    if (item.id !== entryId) return item;
    const next: PlateEntry = { ...item, ...patch };
    if (patch.portionIndex !== undefined) next.grams = undefined;
    else if (patch.grams !== undefined) next.portionIndex = undefined;
    if (!Number.isFinite(next.count) || next.count <= 0) next.count = 0.5;
    return next;
  });
  persist();
  rebuildSnapshot(false);
}

export function removePlateItem(entryId: string) {
  hydrate();
  entries = entries.filter((item) => item.id !== entryId);
  if (entries.length === 0) drawerOpen = false;
  persist();
  rebuildSnapshot(true);
}

export function clearPlate() {
  entries = [];
  drawerOpen = false;
  persist();
  rebuildSnapshot(true);
}

export function subscribePlate(listener: () => void): () => void {
  hydrate();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const getSnapshot = () => { hydrate(); return snapshot; };

const ACTIONS = {
  openDrawer: openPlateDrawer, closeDrawer: closePlateDrawer,
  addFood: addFoodToPlate, updateItem: updatePlateItem,
  removeItem: removePlateItem, clear: clearPlate,
};

export function usePlateStore() {
  const snap = useSyncExternalStore(subscribePlate, getSnapshot, getSnapshot);
  return { entries: snap.entries, drawerOpen: snap.drawerOpen, idSet: snap.idSet, ...ACTIONS };
}
