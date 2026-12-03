import { gfetch } from './google';
import type { Item, Solution } from './types';

type Style = 'TITLE' | 'HEADING_1' | 'HEADING_2' | 'NORMAL_TEXT';
const fmt = (iso?: string | null) => (iso ? (isNaN(+new Date(iso)) ? iso : new Date(iso).toLocaleString('pt-BR')) : 'não informado');

/** Cria o Google Docs formatado no Drive do estudante e devolve o link. */
export async function createDoc(item: Item, sol: Solution, studentName: string): Promise<string> {
  const parts: { t: string; s: Style }[] = [];
  const add = (t: string, s: Style = 'NORMAL_TEXT') => parts.push({ t: t + '\n', s });

  add(item.title, 'TITLE');
  add(`Disciplina/Turma: ${item.courseName}`);
  add(`Estudante: ${studentName || '(preencha seu nome)'}`);
  add(`Data da publicação: ${fmt(item.created)}`);
  add(`Prazo de entrega: ${fmt(item.deadline ?? item.analysis?.deadline)}`);
  add('Professor: (preencha, se necessário)');
  add('Atividade original: ' + item.link);
  add('Questões', 'HEADING_1');
  for (const a of sol.answers) {
    add(`Questão ${a.number}`, 'HEADING_2');
    add('Enunciado original:');
    add(a.statement || '(enunciado não identificado)');
    add('Resposta sugerida:');
    add(a.answer);
    if (a.explanation) { add('Explicação:'); add(a.explanation); }
  }
  if (sol.doubts.length) { add('Dúvidas e informações ausentes', 'HEADING_1'); sol.doubts.forEach(d => add('• ' + d)); }
  add('Revisão e observações', 'HEADING_1');
  add('Rascunho gerado com apoio de IA. Confira, entenda e personalize antes de entregar, seguindo as regras do professor e da escola.');
  add('Observações do estudante: ');

  const doc = await gfetch<{ documentId: string }>('https://docs.googleapis.com/v1/documents', {
    method: 'POST', body: JSON.stringify({ title: `${item.courseName} - ${item.title}` }),
  });

  let idx = 1;
  const styles: object[] = [];
  for (const p of parts) {
    const end = idx + p.t.length;
    if (p.s !== 'NORMAL_TEXT') styles.push({ updateParagraphStyle: { range: { startIndex: idx, endIndex: end }, paragraphStyle: { namedStyleType: p.s }, fields: 'namedStyleType' } });
    idx = end;
  }
  await gfetch(`https://docs.googleapis.com/v1/documents/${doc.documentId}:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({ requests: [{ insertText: { location: { index: 1 }, text: parts.map(p => p.t).join('') } }, ...styles] }),
  });
  return `https://docs.google.com/document/d/${doc.documentId}/edit`;
}
