# Log de Implementação - AI Pub Beta

## Resumo

| Métrica | Valor |
|---------|-------|
| **Tempo Total até MVP** | 3h 19min |
| **Data de Início** | 22/01/2026 |
| **Data MVP Concluído** | 23/01/2026 |

---

## Timeline

### 22/01/2026

#### Planejamento
- **Horário**: 18:06 - 19:14 (1h 08min)
- Definição de arquitetura e tecnologias
- Especificação do MVP

#### Implementação
- **Horário**: 19:15 - 19:52 (37min)
- Criação do backend (FastAPI, SQLAlchemy, Socket.IO)
- Criação do frontend (Phaser 3, TypeScript, Vite)

#### Executar Container
- **Horário**: 19:52 - 19:59 (7min)
- Docker Compose setup
- Ajustes e re-execuções de container

---

### 23/01/2026

#### Setup de Base (Alembic, Seed)
- **Horário**: 09:43 - 09:50 (7min)
- Migrations com Alembic
- Seed de dados iniciais

#### Validation
- **Horário**: 09:55 - 11:15 (1h 20min)

##### Erros Encontrados e Resolvidos:

1. **Confusão de URLs entre Codespaces e localhost**
   - Problema: JavaScript roda no navegador do usuário, não no servidor
   - Solução: Usar URLs relativas com proxy do Vite

2. **Socket.IO não encontrando host**
   - Problema: Porta errada e URL de WebSocket incorreta
   - Solução: Detecção dinâmica de URL para Codespaces

3. **CORS Policy**
   - Problema: Origem bloqueada pelo backend
   - Solução: Configurar `cors_allowed_origins = "*"` em modo debug

4. **WebSocket authentication failed**
   - Problema: Lazy loading em código assíncrono (erro `greenlet_spawn`)
   - Solução: Usar `selectinload()` para carregar relações eagerly no SQLAlchemy async

---

## ✅ MVP Concluído!

**Tempo total até MVP: 3h 19min**

| Categoria | Tempo |
|-----------|-------|
| Planejamento | 1h 08min |
| Desenvolvimento | 51min |
| Validação/Debug | 1h 20min |

---

## Bugs Pós-MVP

Ver [bugs.md](bugs.md) para lista de bugs conhecidos.

---

# User Story 3 - Silas Interaction and Queue System

## Resumo

| Métrica | Valor |
|---------|-------|
| **Branch** | `002-silas-interaction` |
| **Data de Início** | 23/01/2026 |
| **Status** | ✅ Funcional (Falta: Ollama LLM + Sprite Silas) |

---

## Timeline

### 23/01/2026

#### Planejamento
- **Início**: 14:30

#### Implementação Silas Core
- **Horário**: ~15:00 - 18:00

##### Funcionalidades Implementadas:
1. **SilasQueue Model** - Tabela para gerenciar fila de clientes
2. **SilasQueueService** - Serviço com lógica de fila, prioridade VIP, timeout
3. **Silas Zone Detection** - Zona visual no MainBarScene que detecta proximidade
4. **Interaction Indicator** - Prompt "Press E to call Silas" quando na zona
5. **Queue System** - Entrada na fila, atualização de posição, saída
6. **Conversation Panel** - Painel que abre quando conversa começa
7. **F-Score Personality** - Silas responde com personalidades diferentes:
   - **Grumpy** (F < 30): "*grumbles* Yeah, yeah... what do you want?"
   - **Neutral** (30 ≤ F < 70): "Welcome. What can I get you?"
   - **Friendly** (F ≥ 70): "Hey, my friend! Great to see you again!"
8. **VIP Priority** - Clientes com F ≥ 70 pulam até 3 posições na fila
9. **30s Timeout** - Usuários chamados da fila têm 30s para responder
10. **Queue Shout** - Silas grita a cada 2 min quando fila > 4 pessoas
11. **silas:accept Event** - Aceitar chamado da fila

##### Erros Encontrados e Resolvidos:

1. **Silas preso como "busy"**
   - Problema: Estado não resetado após desconexão
   - Solução: Limpar SilasQueue table e reiniciar backend

2. **Tradução faltando**
   - Problema: `silas.callPrompt` não existia
   - Solução: Usar chave correta `game.callSilas`

3. **CORS com Socket.IO**
   - Problema: Portas do Codespaces precisam ser públicas
   - Solução: Configurar portas 3000 e 8000 como públicas

##### Arquivos Criados/Modificados:
- `backend/app/services/silas_service.py` - SilasQueueService completo
- `backend/app/websocket/handlers.py` - Handlers silas:call, silas:leave, silas:accept, silas:message
- `backend/app/websocket/events.py` - Eventos QUEUE_TIMEOUT, SILAS_ACCEPT
- `frontend/src/game/ui/SilasUI.ts` - UI com prompt, queue, conversation, shout
- `frontend/src/game/scenes/MainBarScene.ts` - Silas zone, listeners, interaction
- `frontend/src/i18n/en.json` / `pt-BR.json` - Traduções Silas

---

## Próximos Passos

1. **T056** - Criar sprite Silas.ts com animações idle/busy
2. **T071** - Implementar fallback Ollama para respostas pré-gravadas
3. **Integração Ollama** - LLM para respostas dinâmicas do Silas

---

# User Story 4 - Ephemeral Speech Bubbles

## Resumo

| Métrica | Valor |
|---------|-------|
| **Branch** | `003-speech-bubbles` |
| **Data de Início** | 23/01/2026 |
| **Status** | ✅ Completo |

---

## Timeline

### 23/01/2026

#### Implementação Speech Bubbles
- **Horário**: ~18:00

##### Funcionalidades Implementadas:
1. **SpeechBubble Component** - Componente visual com fade-out animado
2. **Chat Input** - Tecla T abre input, Enter envia, ESC fecha
3. **Validação 60 chars** - Backend rejeita mensagens muito longas
4. **Broadcast bubble:show** - Mensagem visível para todos no ambiente
5. **Bubble Tracking** - Sistema gerencia múltiplos bubbles por usuário
6. **Silas Reactions** - SilasReactionService com comentários reativos por máquina

##### Arquivos Criados/Modificados:
- `frontend/src/game/ui/SpeechBubble.ts` - Componente SpeechBubble
- `frontend/src/game/scenes/MainBarScene.ts` - Chat input, listeners, bubble display
- `backend/app/services/silas_service.py` - SilasReactionService
- `backend/app/websocket/events.py` - SILAS_REACT event

##### Fluxo:
1. Usuário pressiona T → Input aparece na tela
2. Digita mensagem (max 60 chars) → Enter para enviar
3. Backend valida e faz broadcast → Todos veem o bubble
4. Bubble aparece acima do avatar com animação pop-in
5. Após 5-6 segundos, fade-out e destruição automática

---

## Próximos Passos

1. **US5** - Private Conversations (painel de chat persistente)
2. **US6** - Self-Service Machines (café, cerveja, chá)
