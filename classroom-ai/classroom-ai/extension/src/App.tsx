import { useEffect, useMemo, useState } from 'react';
import type { Course, Item, PubType, Settings } from './lib/types';
import { clearAll, DEFAULTS, getItems, getSettings, saveItems, saveSettings } from './lib/storage';
import { listCourses, signOut } from './lib/google';
import { syncAll } from './lib/sync';
import { analyze, solve } from './lib/api';
import { createDoc } from './lib/docs';

const TYPE_LABEL: Record<PubType, string> = { atividade: 'Atividade', aviso: 'Aviso', material: 'Material', avaliacao: 'Avaliação', coordenacao: 'Coordenação' };
const STATUS_LABEL = { novo: 'Novo', resumido: 'Resumido', documento: 'Documento criado', revisao: 'Aguardando revisão', entregue: 'Entregue' };
const TABS = [['todas', 'Todas'], ['atividades', 'Atividades'], ['avisos', 'Avisos'], ['materiais', 'Materiais'], ['docs', 'Documentos']] as const;
type Tab = typeof TABS[number][0];

const typeOf = (i: Item): PubType => i.typeOverride ?? i.analysis?.type ?? (i.kind === 'coursework' ? 'atividade' : 'aviso');
const isTask = (t: PubType) => t === 'atividade' || t === 'avaliacao';
const fmt = (s?: string | null) => (s ? (isNaN(+new Date(s)) ? s : new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })) : '');

export default function App() {
  const [items, setItems] = useState<Record<string, Item>>({});
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [courses, setCourses] = useState<Course[]>([]);
  const [view, setView] = useState<'home' | 'settings'>('home');
  const [tab, setTab] = useState<Tab>('todas');
  const [course, setCourse] = useState('');
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { (async () => {
    const [s, it] = await Promise.all([getSettings(), getItems()]);
    setSettings(s); setItems(it);
    if (!s.courseIds.length) setView('settings');
  })(); }, []);

  const update = (id: string, patch: Partial<Item>) =>
    setItems(prev => { const n = { ...prev, [id]: { ...prev[id], ...patch } }; saveItems(n); return n; });

  async function guarded(fn: () => Promise<void>, id?: string, label = '') {
    setError('');
    if (id) setBusy(b => ({ ...b, [id]: label }));
    try { await fn(); } catch (e) { setError((e as Error).message); }
    finally { if (id) setBusy(b => { const n = { ...b }; delete n[id]; return n; }); }
  }

  const sync = () => guarded(async () => { setSyncing(true); try { setItems((await syncAll(true)).items); } finally { setSyncing(false); } });
  const loadCourses = () => guarded(async () => setCourses(await listCourses(true)));
  const persist = (s: Settings) => { setSettings(s); saveSettings(s); };

  const doAnalyze = (id: string) => guarded(async () => {
    const it = items[id]; const analysis = await analyze(it);
    update(id, { analysis, status: it.status === 'novo' ? 'resumido' : it.status });
  }, id, 'Analisando…');

  const doDoc = (id: string) => guarded(async () => {
    const it = items[id];
    const analysis = it.analysis ?? await analyze(it);
    if (!analysis.questions.length) throw new Error('Nenhuma questão foi identificada nesta publicação.');
    const solution = it.solution ?? await solve(it, analysis);
    const docUrl = await createDoc({ ...it, analysis }, solution, settings.studentName);
    update(id, { analysis, solution, docUrl, status: 'revisao' });
    chrome.tabs.create({ url: docUrl });
  }, id, 'Gerando respostas e documento…');

  const list = useMemo(() => Object.values(items)
    .filter(i => !course || i.courseId === course)
    .filter(i => {
      const t = typeOf(i);
      return tab === 'todas' || (tab === 'atividades' && isTask(t)) || (tab === 'avisos' && (t === 'aviso' || t === 'coordenacao')) || (tab === 'materiais' && t === 'material') || (tab === 'docs' && !!i.docUrl);
    })
    .sort((a, b) => (+!!b.deadline - +!!a.deadline) || (a.deadline && b.deadline ? +new Date(a.deadline) - +new Date(b.deadline) : +new Date(b.created) - +new Date(a.created))), [items, tab, course]);

  const allCourses = useMemo(() => [...new Map(Object.values(items).map(i => [i.courseId, i.courseName])).entries()], [items]);

  if (view === 'settings') return (
    <div className="app">
      <header><h1>Configurações</h1><button className="ghost" onClick={() => setView('home')}>✕</button></header>
      <label>URL do backend<input value={settings.backendUrl} onChange={e => persist({ ...settings, backendUrl: e.target.value })} /></label>
      <label>Seu nome (para o documento)<input value={settings.studentName} onChange={e => persist({ ...settings, studentName: e.target.value })} /></label>
      <label className="row"><input type="checkbox" checked={settings.notify} onChange={e => persist({ ...settings, notify: e.target.checked })} /> Notificações de novas atividades e prazos</label>
      <h2>Turmas acompanhadas</h2>
      <button onClick={loadCourses}>Entrar com Google e carregar turmas</button>
      {courses.map(c => (
        <label key={c.id} className="row"><input type="checkbox" checked={settings.courseIds.includes(c.id)}
          onChange={e => persist({ ...settings, courseIds: e.target.checked ? [...settings.courseIds, c.id] : settings.courseIds.filter(x => x !== c.id) })} />
          {c.name}{c.section ? ` · ${c.section}` : ''}</label>
      ))}
      {error && <p className="err">{error}</p>}
      <div className="actions">
        <button onClick={() => { setView('home'); sync(); }} disabled={!settings.courseIds.length}>Salvar e sincronizar</button>
        <button className="danger" onClick={async () => { if (confirm('Desconectar a conta e apagar todos os dados locais?')) { await signOut(); await clearAll(); setItems({}); setSettings(DEFAULTS); setCourses([]); } }}>Desconectar e apagar dados</button>
      </div>
    </div>
  );

  return (
    <div className="app">
      <header>
        <h1>Classroom AI</h1>
        <div><button onClick={sync} disabled={syncing}>{syncing ? 'Sincronizando…' : '↻ Sincronizar'}</button>
          <button className="ghost" onClick={() => setView('settings')} title="Configurações">⚙️</button></div>
      </header>
      <nav>{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav>
      <select value={course} onChange={e => setCourse(e.target.value)}>
        <option value="">Todas as turmas</option>{allCourses.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
      </select>
      {error && <p className="err">{error}</p>}
      {!list.length && <p className="empty">Nada por aqui. Toque em “Sincronizar”.</p>}
      {list.map(i => {
        const t = typeOf(i); const a = i.analysis; const b = busy[i.id];
        return (
          <article key={i.id}>
            <div className="meta"><span>{i.courseName}</span><span className={`badge s-${i.status}`}>{STATUS_LABEL[i.status]}</span></div>
            <h3>{i.title}</h3>
            <div className="meta">
              <select value={t} title="Corrigir tipo" onChange={e => update(i.id, { typeOverride: e.target.value as PubType })}>
                {Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <span>{fmt(i.created)}</span>{(i.deadline ?? a?.deadline) && <b>Prazo: {fmt(i.deadline ?? a?.deadline)}</b>}
            </div>
            {a ? (
              <div className="sum"><p>{a.summary}</p>
                {!!a.instructions.length && <ul>{a.instructions.map((x, k) => <li key={k}>{x}</li>)}</ul>}
                {!!a.questions.length && <small>{a.questions.length} questão(ões) identificada(s)</small>}</div>
            ) : <p className="muted">{i.text.slice(0, 140) || '(sem texto)'}</p>}
            {!!i.attachments.length && <small>📎 {i.attachments.map(x => x.title).join(', ')}</small>}
            <div className="actions">
              {b ? <span className="muted">{b}</span> : <>
                {!a && <button onClick={() => doAnalyze(i.id)}>Resumir</button>}
                {isTask(t) && !i.docUrl && <button onClick={() => doDoc(i.id)}>Gerar respostas + Docs</button>}
                {i.docUrl && <button onClick={() => chrome.tabs.create({ url: i.docUrl! })}>Abrir Docs</button>}
                <button className="ghost" onClick={() => chrome.tabs.create({ url: i.link })}>{i.docUrl ? 'Abrir para entregar' : 'Abrir no Classroom'}</button>
                {i.docUrl && i.status !== 'entregue' && <button className="ghost" onClick={() => confirm('Marcar como entregue? (Confirme que você já enviou no Classroom.)') && update(i.id, { status: 'entregue' })}>Marcar entregue</button>}
              </>}
            </div>
          </article>
        );
      })}
    </div>
  );
}
