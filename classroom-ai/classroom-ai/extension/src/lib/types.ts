export type PubType = 'atividade' | 'aviso' | 'material' | 'avaliacao' | 'coordenacao';
export type Status = 'novo' | 'resumido' | 'documento' | 'revisao' | 'entregue';
export interface Attachment { title: string; url: string }
export interface Course { id: string; name: string; section?: string }
export interface Publication {
  id: string; courseId: string; courseName: string; kind: 'announcement' | 'coursework';
  title: string; text: string; link: string; created: string; deadline?: string; attachments: Attachment[];
}
export interface Question { number: string; statement: string }
export interface Analysis {
  type: PubType; summary: string; keyPoints: string[]; instructions: string[];
  deadline: string | null; materials: string[]; nextActions: string[]; questions: Question[];
}
export interface Answer { number: string; statement: string; answer: string; explanation: string }
export interface Solution { answers: Answer[]; doubts: string[] }
export interface Item extends Publication {
  analysis?: Analysis; typeOverride?: PubType; solution?: Solution; docUrl?: string; status: Status;
}
export interface Settings { backendUrl: string; courseIds: string[]; studentName: string; notify: boolean }
