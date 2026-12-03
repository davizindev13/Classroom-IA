import type { Item, Settings } from './types';

export const DEFAULTS: Settings = { backendUrl: 'http://localhost:3001', courseIds: [], studentName: '', notify: true };

export async function getSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...(settings ?? {}) };
}
export const saveSettings = (settings: Settings) => chrome.storage.local.set({ settings });

export async function getItems(): Promise<Record<string, Item>> {
  const { items } = await chrome.storage.local.get('items');
  return items ?? {};
}
export const saveItems = (items: Record<string, Item>) => chrome.storage.local.set({ items });

export async function getReminded(): Promise<string[]> {
  const { reminded } = await chrome.storage.local.get('reminded');
  return reminded ?? [];
}
export const saveReminded = (reminded: string[]) => chrome.storage.local.set({ reminded });

/** Apaga todos os dados locais (botão "desconectar e apagar"). */
export const clearAll = () => chrome.storage.local.clear();
