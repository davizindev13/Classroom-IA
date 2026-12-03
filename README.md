Classroom AI — Extensão Chrome
Extensão (Manifest V3) que acompanha as publicações do Google Classroom, resume e classifica cada uma com o Gemini, sugere respostas para atividades e cria um Google Docs editável para você revisar. Nada é entregue automaticamente.

A extensão depende do backend em ../backend, que guarda a chave do Gemini. Sem ele, o resumo e a geração de respostas não funcionam.
Recursos
Lista as turmas ativas e acompanha somente as que você escolher.
Sincroniza avisos e atividades sem duplicar o que já foi processado (a cada 30 min em segundo plano e sob demanda).
Resumir: resumo em linguagem simples, instruções, prazo, materiais e questões identificadas.
Classificação em Atividade, Aviso, Material, Avaliação ou Coordenação, com correção manual.
Gerar respostas + Docs: respostas sugeridas com explicação e lista de dúvidas, em um Google Docs formatado no seu Drive.
Painel com abas (Todas, Atividades, Avisos, Materiais, Documentos), filtro por turma e ordenação por prazo.
Estados: Novo → Resumido → Aguardando revisão → Entregue (este último é marcado por você).
Notificações de novas atividades, prazos nas próximas 24 h e falhas de sincronização.
Botão para desconectar a conta e apagar todos os dados locais.
Requisitos
Google Chrome (ou navegador baseado em Chromium com suporte a chrome.identity).
Node.js 18+.
Backend em execução (veja ../backend).
Projeto no Google Cloud com a Classroom API e a Google Docs API ativadas.
Instalação
cd extension
npm install
npm run build

Abra chrome://extensions e ative o Modo do desenvolvedor.
Clique em Carregar sem compactação e selecione a pasta extension/dist.
Copie o ID da extensão exibido no cartão.
Configurar o OAuth
No Google Cloud, em APIs e serviços → Tela de permissão OAuth, adicione os escopos abaixo e inclua sua conta como usuário de teste.
Em Credenciais, crie um ID do cliente OAuth do tipo Extensão do Chrome, informando o ID copiado.
Cole o client ID em public/manifest.json, no campo oauth2.client_id.
Rode npm run build de novo e clique em Recarregar na página de extensões.

Escopo
Uso
classroom.courses.readonly
Listar suas turmas
classroom.announcements.readonly
Ler avisos
classroom.course-work.readonly
Ler atividades e prazos
documents
Criar e formatar o Google Docs


ID estável: o ID da extensão muda se a pasta for carregada de outro lugar. Para fixá-lo, adicione uma chave "key" ao manifest.json (gerada pelo Chrome Web Store ou por um par de chaves próprio) e use o mesmo ID no OAuth client.
Primeiro uso
Abra o popup e vá em ⚙️ Configurações.
Confira a URL do backend (padrão http://localhost:3001) e informe seu nome para o cabeçalho do documento.
Clique em Entrar com Google e carregar turmas, aceite as permissões e marque as turmas desejadas.
Clique em Salvar e sincronizar.
Em cada cartão, use Resumir ou Gerar respostas + Docs.
Revise o documento, clique em Abrir para entregar e conclua a entrega no próprio Classroom. Depois, use Marcar entregue.
Scripts
Comando
O que faz
npm run build
Checa tipos (tsc --noEmit) e gera dist/
npm run dev
vite build --watch; recarregue a extensão após cada build

Estrutura
extension/
├── popup.html              # ponto de entrada do painel
├── public/
│   ├── manifest.json       # permissões, OAuth e service worker
│   └── icons/icon128.png
├── vite.config.ts          # build com duas entradas: popup e background
└── src/
    ├── main.tsx · App.tsx · styles.css   # painel React
    ├── background.ts       # alarmes, sincronização e notificações
    └── lib/
        ├── google.ts       # OAuth (chrome.identity), Classroom API
        ├── sync.ts         # sincronização sem duplicar itens
        ├── api.ts          # chamadas ao backend (analyze/solve)
        ├── docs.ts         # criação e formatação do Google Docs
        ├── storage.ts      # chrome.storage.local
        └── types.ts
Como funciona
Popup / Service worker
   │  token OAuth (chrome.identity)
   ├─► Classroom API ─► publicações
   ├─► Backend ─► Gemini ─► resumo, tipo, questões, respostas
   └─► Docs API ─► documento no seu Drive

Os tokens Google ficam no navegador. O backend só os recebe para validá-los e nunca os repassa ao modelo.
Só são enviados ao backend: título, texto, prazo e nomes/links dos anexos da publicação analisada.
Dados locais (chrome.storage.local): settings, items (publicações, resumos, respostas e links dos docs) e reminded (prazos já notificados).
Permissões da extensão
Permissão
Motivo
identity
Login Google/OAuth
storage
Guardar configurações e histórico localmente
alarms
Sincronização periódica
notifications
Avisos de atividades, prazos e falhas
host_permissions Classroom/Docs
Chamadas às APIs do Google
host_permissions http://localhost:3001/*
Backend local


Se for hospedar o backend em outro endereço, adicione-o em host_permissions e use HTTPS.
Solução de problemas
Sintoma
O que verificar
"Não foi possível autenticar com o Google"
client_id no manifest, ID da extensão igual ao do OAuth client, sua conta como usuário de teste
"Sem permissão" (403)
Conta escolar com apps de terceiros bloqueados pelo administrador do Workspace
"Backend indisponível"
Backend rodando, URL correta nas configurações e host_permissions
Erro 401 do backend
GOOGLE_CLIENT_ID do backend precisa ser o mesmo do manifest
"Nenhuma questão foi identificada"
A publicação pode ter o enunciado só em anexo (PDF/imagem), que ainda não é lido
Turmas não aparecem
Confirme que a conta é de estudante nas turmas e que a Classroom API está ativada
Alterações não aparecem
Rode npm run build e recarregue a extensão em chrome://extensions

Limitações
A Classroom API só permite anexar arquivos a trabalhos criados pelo mesmo projeto do Google Cloud. Em atividades de professores isso normalmente não é possível, então a extensão cria o Doc, abre a atividade e deixa a entrega com você.
Anexos: apenas títulos e links são considerados; leitura de PDFs e imagens do Drive ainda não está implementada.
Respostas sugeridas são material de estudo. Revise, entenda e siga as regras do professor e da escola.
