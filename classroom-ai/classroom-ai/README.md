# Classroom AI

Extensão Chrome (Manifest V3) + backend Node que resume publicações do Google Classroom com Gemini,
classifica atividades, sugere respostas e cria Google Docs para revisão.

## Estrutura
- `extension/` – React + TypeScript (Vite). Tokens Google ficam no navegador (`chrome.identity`).
- `backend/` – Node + Express. Só ele conhece a `GEMINI_API_KEY`. Recebe texto da publicação e devolve JSON validado.

## Configuração
1. **Google Cloud**: crie um projeto e ative *Classroom API*, *Google Docs API*. Em *OAuth consent screen* adicione os escopos
   (`classroom.courses.readonly`, `classroom.announcements.readonly`, `classroom.course-work.readonly`, `documents`) e sua conta como usuário de teste.
2. **Extensão**: `cd extension && npm install && npm run build`. Em `chrome://extensions` ative o modo desenvolvedor → *Carregar sem compactação* → pasta `extension/dist`.
   Copie o **ID** da extensão.
3. **OAuth Client**: em *Credentials* crie um *OAuth client ID* do tipo **Chrome extension** com esse ID. Cole o client ID em
   `extension/public/manifest.json` (`oauth2.client_id`) e rode `npm run build` de novo, recarregando a extensão.
4. **Gemini**: crie uma chave em https://aistudio.google.com/apikey.
5. **Backend**: `cd backend && cp .env.example .env` (preencha `GEMINI_API_KEY` e `GOOGLE_CLIENT_ID`), `npm install && npm run dev`.
6. Abra o popup → ⚙️ → *Carregar turmas* → escolha as turmas → *Sincronizar*.

## Fluxo
Sincronizar → cartão da publicação → **Analisar** (resumo/classificação, com correção manual do tipo) →
**Gerar respostas + Docs** → revisar o documento → **Abrir para entregar** → você mesmo confirma a entrega no Classroom.

## Limitações conhecidas (conforme o documento de ideia)
- A Classroom API só permite anexar arquivos a trabalhos criados pelo mesmo projeto Cloud; para atividades de professores
  normalmente **não é possível anexar via API**. Por isso o MVP cria o Doc, abre a atividade e **nunca entrega automaticamente**.
- Anexos: o MVP lista título/link dos anexos e envia isso ao Gemini; leitura de PDF/imagens do Drive fica para a próxima etapa (exige escopo `drive.readonly`).
- Contas escolares podem ter apps de terceiros bloqueados pelo administrador do Workspace.
- Respostas sugeridas são material de estudo: revise, entenda e siga as regras da sua escola.
