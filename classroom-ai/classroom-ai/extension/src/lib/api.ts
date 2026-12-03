import { getToken } from './google';
import { getSettings } from './storage';
import type { Analysis, Publication, Solution } from './types';

async function post<T>(path: string, body: unknown): Promise<T> {
  const { backendUrl } = await getSettings();
  const token = await getToken(true);
  let r: Response;
  try {
    r = await fetch(backendUrl.replace(/\/$/, '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body),
    });
  } catch { throw new Error('Backend indisponível. Verifique se ele está rodando e a URL nas configurações.'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as any).error ?? `Erro ${r.status}`);
  return data as T;
}

const slim = (p: Publication) => ({ kind: p.kind, courseName: p.courseName, title: p.title, text: p.text, deadline: p.deadline, attachments: p.attachments });

export const analyze = (p: Publication) => post<Analysis>('/api/analyze', { publication: slim(p) });
export const solve = (p: Publication, analysis: Analysis) => post<Solution>('/api/solve', { publication: slim(p), analysis });
