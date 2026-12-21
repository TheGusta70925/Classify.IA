# Classify.IA

Plataforma de atendimento ao cliente que usa inteligência artificial para classificar e encaminhar solicitações automaticamente para o setor correto.

---

## 1. Sobre o projeto

O **Classify.IA** resolve o problema da triagem manual de chamados, que costuma gerar filas lentas, erros de direcionamento e falta de visibilidade sobre o atendimento.

Ele é voltado para equipes de atendimento, gestores e administradores que desejam receber mensagens de clientes, priorizar casos críticos com segurança e acompanhar toda a operação em um só lugar — combinando classificação assistida por IA com regras de encaminhamento previsíveis e auditáveis.

---

## 2. Funcionalidades

- **Chat público sem cadastro:** o cliente envia sua solicitação e acompanha toda a conversa usando um código de acesso único.
- **Triagem e encaminhamento automático:** cada atendimento é categorizado, priorizado e direcionado ao setor responsável, ou enviado para revisão humana em casos ambíguos ou de risco.
- **Central de atendimentos por perfil:** áreas organizadas para atendentes, revisores, gestores e administradores.
- **Conversa em tempo real entre cliente e equipe:** troca de mensagens direta no mesmo atendimento, com aviso automático informando para qual setor o chamado foi direcionado.
- **Dashboard de indicadores:** visão consolidada de volume, categorias, setores, atendimentos recentes e status da operação.
- **Painel administrativo:** gestão de usuários, setores, departamentos e alertas da fila.
- **Observabilidade e avaliação da IA:** rastreamento das chamadas à IA e bateria de testes com exemplos rotulados para acompanhar a qualidade das classificações.

---

## 3. Tecnologias utilizadas

- **Linguagens:** JavaScript (ESM), SQL
- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Fastify, Knex, Zod, pg-boss
- **Banco de dados:** PostgreSQL
- **IA e Observabilidade:** Gemini (ou API compatível com OpenAI), Langfuse
- **Infraestrutura e Testes:** Docker, Docker Compose, Vitest, Testcontainers, Playwright

---

## 4. Como executar

A forma mais simples é via **Docker Compose** (sobe banco, observabilidade, API, worker e interface web):

1. Certifique-se de ter o **Docker Desktop** aberto e um arquivo `.env` configurado na raiz.
2. Execute na raiz do projeto:
   ```bash
   npm run dev:docker
   ```
   *(No Windows PowerShell, se houver bloqueio de scripts, use `npm.cmd run dev:docker`.)*
3. Acesse:
   - **Aplicação:** `http://localhost:5173`
   - **API:** `http://localhost:3000/api/v1/health`
   - **Langfuse:** `http://localhost:3100`

Para instruções de execução local sem Docker, variáveis de ambiente, contas padrão, endpoints e comandos de teste, consulte a [DOCUMENTACAO.md](./DOCUMENTACAO.md).

---

## 5. Estrutura do projeto

```text
.
├── backend/            # API, worker de triagem com IA, migrations, seeds e testes
├── frontend/           # Interface web em React (chat público, dashboard, atendimentos e admin)
├── docker-compose.yml  # Orquestração dos containers do projeto
├── DOCUMENTACAO.md     # Documentação técnica detalhada
└── README.md           # Apresentação do projeto
```

---

## 6. Demonstração

https://github.com/user-attachments/assets/a2684781-20b8-4c73-801e-101d49f32e34
