import { getItems, getReminded, getSettings, saveReminded } from './lib/storage';
import { syncAll } from './lib/sync';

const icon = 'icons/icon128.png';

chrome.runtime.onInstalled.addListener(() => chrome.alarms.create('sync', { periodInMinutes: 30 }));

chrome.alarms.onAlarm.addListener(async a => {
  if (a.name !== 'sync') return;
  const settings = await getSettings();
  if (!settings.notify || !settings.courseIds.length) return;
  try {
    const { fresh, items } = await syncAll(false);
    const tasks = fresh.filter(i => i.kind === 'coursework');
    if (tasks.length) chrome.notifications.create({ type: 'basic', iconUrl: icon, title: 'Nova atividade no Classroom', message: tasks.map(t => `${t.courseName}: ${t.title}`).slice(0, 3).join('\n') });
    else if (fresh.length) chrome.notifications.create({ type: 'basic', iconUrl: icon, title: 'Novas publicações', message: `${fresh.length} nova(s) publicação(ões).` });

    // lembretes de prazo (próximas 24h), uma vez por item
    const reminded = await getReminded();
    const soon = Object.values(items).filter(i => i.deadline && i.status !== 'entregue' && !reminded.includes(i.id) && +new Date(i.deadline) - Date.now() < 864e5 && +new Date(i.deadline) > Date.now());
    for (const i of soon) chrome.notifications.create({ type: 'basic', iconUrl: icon, title: 'Prazo se aproximando', message: `${i.courseName}: ${i.title}` });
    if (soon.length) await saveReminded([...reminded, ...soon.map(i => i.id)]);
  } catch (e) {
    if (settings.notify) chrome.notifications.create({ type: 'basic', iconUrl: icon, title: 'Classroom AI: falha na sincronização', message: (e as Error).message.slice(0, 150) });
  }
});
