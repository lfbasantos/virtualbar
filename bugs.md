# Bugs

- Somente marque um bug como concluído e registre a solução final, quando for confirmado pelo usuário que o problema está resolvido.


## Bug 1 - Nome do Avatar não acompanha o Avatar
- Quando clico no avatar pra movimentar o nome do avatar o acompanha. Quando movimento com WASD, o nome fica parado no lugar.

### Status do Bug: ✅ Resolvido
**Solução**: O método `update()` da cena não chamava `avatar.update()`, que sincroniza a posição do container (nome) com o sprite. Adicionada a chamada em `MainBarScene.update()`.

## Bug 2 - Bubble não acompanha avatar
- Quando digito T e mando uma mensagem, a mensagem não segue o avatar se eu me movimentar.

### Status do Bug: ✅ Resolvido
**Solução**: O método `updateSpeechBubbles()` foi adicionado ao `MainBarScene.update()` para sincronizar a posição dos speech bubbles com os avatares em movimento.

## Bug 3 - Conversa com Silas
- Quando digito T para falar com Silas, ou seja, digitei E e depois T, o balão de mensagem para conversar com ele não aparece.

### Status do Bug: ✅ Resolvido
**Solução**: A detecção de conflito entre chat input (tecla T) e painel de conversa com Silas foi implementada. Agora o chat input só abre quando não há uma conversa ativa com Silas (`!this.isInConversation`), evitando sobreposição de interfaces.

## Bug 4 - Maria não vê João.
- Quando abro um browser como João, e outro browser como Maria, no browser de joão eu vejo maria, mas no browser de Maria eu não vejo joão.

### Status do Bug: ✅ Resolvido
**Causa Raiz**: Race condition - os event listeners do WebSocket eram registrados APÓS a autenticação, mas o evento `players:list` era enviado DURANTE a autenticação. Isso fazia com que o segundo cliente a conectar perdesse a lista de jogadores já online.

**Solução**: Movida a chamada de `setupSocketListeners()` para ANTES de `authenticate()` em `MainBarScene.connectWebSocket()`, garantindo que todos os listeners estejam registrados quando os eventos forem emitidos.

**Alterações**:
- [MainBarScene.ts](frontend/src/game/scenes/MainBarScene.ts#L492): Invertida a ordem de `setupSocketListeners()` e `authenticate()` no método `connectWebSocket()`


## Bug 5 - Na tela de maria o mouse não funciona e vice-versa
- Quando uso o mouse na tela de joão, maria não vê a movimentação, e vice-versa. WASD funciona corretamente.

### Status do Bug: ✅ Resolvido
**Causa Raiz**: O movimento por clique (click-to-move) não emitia eventos para o servidor. O método `moveToPosition()` apenas iniciava o pathfinding local, mas diferente do movimento por teclado que emite `move:keyboard` continuamente, não havia emissão de `move:click` durante o pathfinding.

**Solução**: Adicionada emissão throttled de `move:click` durante o pathfinding no loop de `update()` do `MainBarScene`, similar ao comportamento do movimento por teclado.

**Alterações**:
- [MainBarScene.ts](frontend/src/game/scenes/MainBarScene.ts#L822-L828): Adicionado bloco que emite `move:click` quando `isPathfinding` é true, usando o mesmo throttle do movimento por teclado (50ms)

## Bug 6 - Silas não sai do ocupado
- Quando digito E para João falar com Silas, e depois digito E com Maria, silas diz que está ocupado. Então quando digito Esc com João, Silas diz a Maria para digitar E em 30s e nunca mais sai dessa tela.

### Status do Bug: ✅ Resolvido
**Causa Raiz (Múltipla)**:
1. **Timeout não executava**: A função `on_timeout()` estava definida sem parâmetros, mas `start_call_timeout()` tentava chamá-la com `(user_id, socket_id)`, causando erro silencioso que impedia a execução do timeout.
2. **Fila vazia não tratada**: Quando o timeout removia o último usuário da fila, `_call_next_in_queue()` não tinha lógica para definir Silas como idle quando `next_customer` era `None`.

**Solução**:
1. Corrigida assinatura do callback `on_timeout(timeout_user_id, timeout_socket_id)` para aceitar os parâmetros enviados por `start_call_timeout()`
2. Adicionado bloco `else` em `_call_next_in_queue()` que define Silas como idle e faz broadcast do estado quando não há mais ninguém na fila

**Alterações**:
- [handlers.py](backend/app/websocket/handlers.py#L651): Corrigida assinatura da função `on_timeout` para aceitar `(timeout_user_id, timeout_socket_id)`
- [handlers.py](backend/app/websocket/handlers.py#L668-L676): Adicionado tratamento para fila vazia no `_call_next_in_queue()`

## Bug 6 - Mensagens privadas sem sincronia
- O Sidebar está abrindo quando clico no avatar de Maria, e mando a mensagem. Mas na tela de Maria não há nenhum aviso. Somente quando Maria também clica no avatar de joão, o sidebar dela abre. E quando entrei com um terceiro usuário, Ana, e enviei mensagem a Maria, a mensagem de Ana só apareceu pra Maria, quando Maria enviou mensagem a Ana.

### Status do Bug: ✅ Resolvido
**Causa Raiz (Múltipla)**:
1. **SocketService.on() silenciosamente falhava**: O método `on()` usava optional chaining (`this.socket?.on`) que não fazia nada se o socket não existisse. Listeners registrados antes da conexão eram simplesmente perdidos.
2. **Loop infinito no renderMessages**: O método `addMessageToUI()` fazia `this.messages.push(message)` dentro dele. Quando `renderMessages()` iterava sobre `this.messages` e chamava `addMessageToUI()`, criava um loop infinito, causando freeze do frontend.
3. **Ordem de inicialização frágil**: O Sidebar era criado (linha 125) antes de `connectWebSocket()` (linha 128), fazendo com que `setupSocketListeners()` rodasse quando o socket ainda era `null`.

**Solução**:
1. Refatorado `SocketService` para armazenar listeners em `pendingListeners` Map, registrando-os quando o socket conecta
2. Separado `addMessageToUI()` (apenas renderiza) de `appendNewMessage()` (adiciona ao array + renderiza)
3. Adicionada notificação visual flutuante quando mensagem chega e sidebar está fechada

**Alterações**:
- [SocketService.ts](frontend/src/services/SocketService.ts): Adicionado `pendingListeners` Map e `registerPendingListeners()` para garantir que listeners funcionem independente da ordem de inicialização
- [Sidebar.ts](frontend/src/ui/Sidebar.ts): Separado `appendNewMessage()` de `addMessageToUI()` para evitar loop infinito; adicionado `showUnreadNotification()` para notificações

## Bug 7 - Ao digitar as mensagens privadas, WASD está movimentando o avatar
- Quando entro no chat privado e tento digitar uma mensagem WASD está movimentando o avatar.