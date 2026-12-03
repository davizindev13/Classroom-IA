import type { Attachment, Course, Publication } from './types';

export async function getToken(interactive: boolean): Promise<string> {
  const r = await chrome.identity.getAuthToken({ interactive });
  const token = typeof r === 'string' ? r : r?.token;
  if (!token) throw new Error('Não foi possível autenticar com o Google.');
  return token;
}

export async function signOut() {
  try {
    const token = await getToken(false);
    await chrome.identity.removeCachedAuthToken({ token });
    await fetch('https://oauth2.googleapis.com/revoke?token=' + token, { method: 'POST' });
  } catch { /* já desconectado */ }
}

export async function gfetch<T>(url: string, init: RequestInit = {}, interactive = true, retry = true): Promise<T> {
  const token = await getToken(interactive);
  const r = await fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (r.status === 401 && retry) {
    await chrome.identity.removeCachedAuthToken({ token });
    return gfetch<T>(url, init, interactive, false);
  }
  if (!r.ok) {
    const msg = (await r.json().catch(() => null))?.error?.message ?? r.statusText;
    throw new Error(r.status === 403 ? `Sem permissão (${msg}). Pode ser restrição do administrador da escola.` : `Google ${r.status}: ${msg}`);
  }
  return r.json();
}

const CR = 'https://classroom.googleapis.com/v1';

export async function listCourses(interactive = true): Promise<Course[]> {
  const d = await gfetch<{ courses?: any[] }>(`${CR}/courses?courseStates=ACTIVE&studentId=me&pageSize=50`, {}, interactive);
  return (d.courses ?? []).map(c => ({ id: c.id, name: c.name, section: c.section }));
}

function mapMaterials(ms: any[] = []): Attachment[] {
  return ms.flatMap((m): Attachment[] => {
    if (m.driveFile) return [{ title: m.driveFile.driveFile.title, url: m.driveFile.driveFile.alternateLink }];
    if (m.link) return [{ title: m.link.title || m.link.url, url: m.link.url }];
    if (m.youTubeVideo) return [{ title: m.youTubeVideo.title, url: m.youTubeVideo.alternateLink }];
    if (m.form) return [{ title: m.form.title, url: m.form.formUrl }];
    return [];
  });
}

function dueIso(w: any): string | undefined {
  const d = w.dueDate;
  if (!d?.year) return undefined;
  const t = w.dueTime ?? {};
  return new Date(Date.UTC(d.year, d.month - 1, d.day, t.hours ?? 23, t.minutes ?? 59)).toISOString();
}

export async function fetchPublications(course: Course, interactive = false): Promise<Publication[]> {
  const [ann, work] = await Promise.all([
    gfetch<{ announcements?: any[] }>(`${CR}/courses/${course.id}/announcements?pageSize=15&announcementStates=PUBLISHED`, {}, interactive).catch(() => ({ announcements: [] as any[] })),
    gfetch<{ courseWork?: any[] }>(`${CR}/courses/${course.id}/courseWork?pageSize=15&orderBy=updateTime%20desc`, {}, interactive).catch(() => ({ courseWork: [] as any[] })),
  ]);
  const base = { courseId: course.id, courseName: course.name };
  const a: Publication[] = (ann.announcements ?? []).map(x => ({
    ...base, id: `a:${course.id}:${x.id}`, kind: 'announcement', title: (x.text ?? 'Aviso').split('\n')[0].slice(0, 80),
    text: x.text ?? '', link: x.alternateLink, created: x.creationTime, attachments: mapMaterials(x.materials),
  }));
  const w: Publication[] = (work.courseWork ?? []).map(x => ({
    ...base, id: `w:${course.id}:${x.id}`, kind: 'coursework', title: x.title, text: x.description ?? '',
    link: x.alternateLink, created: x.creationTime, deadline: dueIso(x), attachments: mapMaterials(x.materials),
  }));
  return [...w, ...a];
}
