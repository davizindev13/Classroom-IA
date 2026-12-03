# Classroom AI

### O seu copiloto inteligente de estudos dentro do Google Classroom

Cansado de perder prazos no meio de dezenas de avisos ou travar na hora de começar uma atividade? O **Classroom AI** é uma extensão para Google Chrome (Manifest V3) que transforma a forma como você gerencia sua rotina acadêmica.

Conectado à inteligência do **Gemini**, ele monitora suas turmas, traduz enunciados longos em resumos diretos, organiza suas demandas e até cria rascunhos de respostas prontos para você revisar no Google Docs. **Tudo no seu controle — nada é entregue sem a sua palavra final.**

---

## O que ele faz por você?

* **Radar Automático (Zero Bagunça):** Sincroniza avisos e tarefas a cada 30 minutos (ou quando você quiser), filtrando apenas as turmas que você escolher e sem duplicar nada.
* **Resumo Instantâneo:** Transforma textos longos em linguagem simples, destacando instruções, prazos, materiais de apoio e as questões que você precisa responder.
* **Organização Inteligente:** Classifica cada publicação automaticamente em *Atividade*, *Aviso*, *Material*, *Avaliação* ou *Coordenação* (com ajuste manual caso precise).
* **Assistente de Rascunho + Google Docs:** Com um clique, o Gemini sugere respostas explicadas, levanta pontos de dúvida e cria um **Google Docs formatado direto no seu Drive** para você editar.
* **Painel de Controle Completo:** Navegue por abas (*Todas, Atividades, Avisos, Materiais, Documentos*), filtre por matéria e ordene pelo prazo mais próximo.
* **Fluxo de Entrega Visual:** Acompanhe seu progresso passo a passo:
`Novo` → `Resumido` → `Aguardando revisão` → `Entregue`
* **Alertas Inteligentes:** Receba notificações de novas tarefas e avisos críticos quando faltar menos de 24 horas para um prazo.

---

## Por baixo do capô (Arquitetura e Privacidade)

A extensão trabalha em conjunto com um servidor backend local para manter sua chave do Gemini protegida, garantindo total privacidade dos seus dados:

1. **Coleta Segura:** A extensão usa o login oficial do Google (`chrome.identity`) para ler apenas o necessário das suas turmas.
2. **Processamento com IA:** Apenas o título, enunciado, prazo e links dos anexos vão para o backend consultar o Gemini.
3. **Entrega no Drive:** O rascunho volta formatado direto para o seu Google Docs, pronto para você estudar, adaptar e enviar manualmente no Classroom.

> **Privacidade em primeiro lugar:** Seus tokens de acesso nunca saem do navegador para a IA, e você pode desconectar sua conta e limpar todo o histórico local com um único clique.

---

## Stack e Engenharia

* **Core:** Chrome Extension (Manifest V3) + TypeScript + Vite
* **Interface:** Painel reativo em React com gestão de estado local (`chrome.storage.local`)
* **Integrações:** Google Classroom API, Google Docs API e Google OAuth 2.0
* **Inteligência:** Gemini API (via backend dedicado em Node.js)

---

## Transparência e Boas Práticas

* **Foco no Aprendizado:** As respostas geradas funcionam como material de estudo e ponto de partida. A revisão, compreensão e entrega final no Classroom continuam 100% na mão do estudante.
* **Escopo Atual:** A leitura analisa textos e links das publicações (leitura profunda de arquivos PDF e imagens anexadas está no radar para futuras versões).
