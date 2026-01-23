# Bugs

- Somente marque um bug como concluído e registre a solução final, quando for confirmado pelo usuário que o problema está resolvido.


## Bug 1 - Nome do Avatar não acompanha o Avatar
- Quando clico no avatar pra movimentar o nome do avatar o acompanha. Quando movimento com WASD, o nome fica parado no lugar.

### Status do Bug: ✅ Resolvido
**Solução**: O método `update()` da cena não chamava `avatar.update()`, que sincroniza a posição do container (nome) com o sprite. Adicionada a chamada em `MainBarScene.update()`.

## Bug 2 - Bubble não acompanha avatar
- Quando digito T e mando uma mensagem, a mensagem não segue o avatar se eu me movimentar.

## Bug 3 - Conversa com Silas
- Quando digito T para falar com Silas, ou seja, digitei E e depois T, o balão de mensagem para conversar com ele não aparece.