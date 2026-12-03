import { fetchPublications, listCourses } from './google';
import { getItems, getSettings, saveItems } from './storage';
import type { Item } from './types';

/** Busca publicações das turmas escolhidas, sem duplicar as já processadas. Retorna as novas. */
export async function syncAll(interactive = false): Promise<{ items: Record<string, Item>; fresh: Item[] }> {
  const settings = await getSettings();
  const items = await getItems();
  const fresh: Item[] = [];
  const courses = (await listCourses(interactive)).filter(c => settings.courseIds.includes(c.id));
  for (const c of courses) {
    for (const p of await fetchPublications(c, interactive)) {
      if (items[p.id]) items[p.id] = { ...items[p.id], ...p };
      else { items[p.id] = { ...p, status: 'novo' }; fresh.push(items[p.id]); }
    }
  }
  await saveItems(items);
  return { items, fresh };
}
