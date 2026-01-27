/**
 * Sidebar component for private conversations
 */
import { I18nService } from '../services/I18nService';
import { ApiService } from '../services/ApiService';
import { SocketService } from '../services/SocketService';

interface User {
  id: string;
  name: string;
  f_score: number;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name?: string;
  body: string;
  timestamp: string;
  is_edited: boolean;
  is_deleted: boolean;
}

interface Conversation {
  id: string;
  other_user: User;
  created_at: string;
  updated_at: string;
  last_message?: Message;
  unread_count: number;
}

export class Sidebar {
  private container: HTMLDivElement;
  private contactsList: HTMLDivElement;
  private chatPanel: HTMLDivElement;
  private messagesContainer: HTMLDivElement;
  private messageInput: HTMLInputElement;
  private currentUserId: string;
  private currentConversationId: string | null = null;
  private conversations: Map<string, Conversation> = new Map();
  private messages: Message[] = [];
  private isVisible: boolean = false;
  private onlineUsers: Map<string, User> = new Map();

  constructor(currentUserId: string) {
    this.currentUserId = currentUserId;
    this.container = this.createContainer();
    this.contactsList = this.createContactsList();
    this.chatPanel = this.createChatPanel();
    this.messagesContainer = this.chatPanel.querySelector('.chat-messages') as HTMLDivElement;
    this.messageInput = this.chatPanel.querySelector('.chat-input input') as HTMLInputElement;

    this.container.appendChild(this.contactsList);
    this.container.appendChild(this.chatPanel);
    document.body.appendChild(this.container);

    // These will be registered when socket connects (SocketService handles pending listeners)
    this.setupSocketListeners();
    this.loadConversations();
  }

  private createContainer(): HTMLDivElement {
    const container = document.createElement('div');
    container.id = 'sidebar';
    container.style.cssText = `
      position: fixed;
      right: 0;
      top: 0;
      height: 100%;
      width: 320px;
      background: rgba(30, 30, 30, 0.95);
      display: flex;
      flex-direction: row;
      transform: translateX(100%);
      transition: transform 0.3s ease;
      z-index: 1000;
      font-family: Arial, sans-serif;
    `;
    return container;
  }

  private createContactsList(): HTMLDivElement {
    const list = document.createElement('div');
    list.className = 'contacts-list';
    list.style.cssText = `
      width: 80px;
      background: rgba(20, 20, 20, 0.9);
      border-right: 1px solid #444;
      display: flex;
      flex-direction: column;
      padding: 8px;
      overflow-y: auto;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      text-align: center;
      padding: 8px 0;
      color: #888;
      font-size: 10px;
      text-transform: uppercase;
      border-bottom: 1px solid #333;
      margin-bottom: 8px;
    `;
    header.textContent = I18nService.t('chat.contacts') || 'Contacts';
    list.appendChild(header);

    return list;
  }

  private createChatPanel(): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = 'chat-panel';
    panel.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      background: rgba(40, 40, 40, 0.95);
    `;

    // Header
    const header = document.createElement('div');
    header.className = 'chat-header';
    header.style.cssText = `
      padding: 12px;
      background: rgba(50, 50, 50, 0.9);
      border-bottom: 1px solid #444;
      display: flex;
      align-items: center;
      justify-content: space-between;
    `;

    const headerTitle = document.createElement('span');
    headerTitle.className = 'chat-header-title';
    headerTitle.style.cssText = `
      color: #fff;
      font-size: 14px;
      font-weight: bold;
    `;
    headerTitle.textContent = I18nService.t('chat.selectContact') || 'Select a contact';

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '✕';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      color: #888;
      font-size: 18px;
      cursor: pointer;
      padding: 4px 8px;
    `;
    closeBtn.onclick = () => this.hide();

    header.appendChild(headerTitle);
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Messages container
    const messagesContainer = document.createElement('div');
    messagesContainer.className = 'chat-messages';
    messagesContainer.style.cssText = `
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    `;
    panel.appendChild(messagesContainer);

    // Input area
    const inputArea = document.createElement('div');
    inputArea.className = 'chat-input';
    inputArea.style.cssText = `
      padding: 12px;
      background: rgba(50, 50, 50, 0.9);
      border-top: 1px solid #444;
      display: flex;
      gap: 8px;
    `;

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = I18nService.t('chat.typeMessage') || 'Type a message...';
    input.maxLength = 2000;
    input.style.cssText = `
      flex: 1;
      padding: 8px 12px;
      border: 1px solid #555;
      border-radius: 4px;
      background: rgba(30, 30, 30, 0.9);
      color: #fff;
      font-size: 13px;
      outline: none;
    `;
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    };

    const sendBtn = document.createElement('button');
    sendBtn.textContent = '→';
    sendBtn.style.cssText = `
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      background: #3498db;
      color: #fff;
      font-size: 16px;
      cursor: pointer;
    `;
    sendBtn.onclick = () => this.sendMessage();

    inputArea.appendChild(input);
    inputArea.appendChild(sendBtn);
    panel.appendChild(inputArea);

    return panel;
  }

  private setupSocketListeners(): void {
    // New message received
    SocketService.on('message:new', (data: unknown) => {
      const payload = data as { conversation_id: string; message: Message };
      if (payload.conversation_id === this.currentConversationId) {
        this.appendNewMessage(payload.message);
      } else {
        // Show notification for messages in other conversations
        this.showUnreadNotification(payload.conversation_id);
      }
      // Update conversation list
      this.loadConversations();
    });

    // Message edited
    SocketService.on('message:edited', (data: unknown) => {
      const payload = data as { message_id: string; new_body: string };
      this.updateMessageInUI(payload.message_id, payload.new_body, true);
    });

    // Message deleted
    SocketService.on('message:deleted', (data: unknown) => {
      const payload = data as { message_id: string };
      this.markMessageDeleted(payload.message_id);
    });

    // Player joined - add to contacts
    SocketService.on('player:join', (data: unknown) => {
      const player = data as User;
      if (player.id !== this.currentUserId) {
        this.onlineUsers.set(player.id, player);
        this.updateContactsList();
      }
    });

    // Player left - update contacts
    SocketService.on('player:leave', (data: unknown) => {
      const payload = data as { user_id: string };
      this.onlineUsers.delete(payload.user_id);
      this.updateContactsList();
    });
  }

  async loadConversations(): Promise<void> {
    try {
      const response = await ApiService.get<{ conversations: Conversation[] }>(
        `/conversations?user_id=${this.currentUserId}`
      );
      this.conversations.clear();
      for (const conv of response.conversations) {
        this.conversations.set(conv.id, conv);
      }
      this.updateContactsList();
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  }

  updateContactsList(): void {
    // Clear existing contacts (keep header)
    const header = this.contactsList.querySelector('div');
    this.contactsList.innerHTML = '';
    if (header) this.contactsList.appendChild(header);

    // Add online users
    const addedUsers = new Set<string>();

    // First add users from conversations
    for (const conv of this.conversations.values()) {
      const user = conv.other_user;
      if (!addedUsers.has(user.id)) {
        this.addContactItem(user, conv.id, conv.unread_count > 0);
        addedUsers.add(user.id);
      }
    }

    // Then add online users not in conversations
    for (const user of this.onlineUsers.values()) {
      if (!addedUsers.has(user.id)) {
        this.addContactItem(user, null, false);
        addedUsers.add(user.id);
      }
    }
  }

  private addContactItem(user: User, conversationId: string | null, hasUnread: boolean): void {
    const item = document.createElement('div');
    item.className = 'contact-item';
    item.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 8px 4px;
      cursor: pointer;
      border-radius: 8px;
      transition: background 0.2s;
      position: relative;
    `;

    // Avatar
    const avatar = document.createElement('div');
    avatar.style.cssText = `
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: ${this.getAvatarColor(user.f_score)};
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: bold;
      font-size: 16px;
    `;
    avatar.textContent = user.name.charAt(0).toUpperCase();

    // Name
    const name = document.createElement('span');
    name.style.cssText = `
      color: #ccc;
      font-size: 10px;
      margin-top: 4px;
      text-align: center;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    `;
    name.textContent = user.name;

    // Unread indicator
    if (hasUnread) {
      const badge = document.createElement('div');
      badge.style.cssText = `
        position: absolute;
        top: 4px;
        right: 4px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #e74c3c;
      `;
      item.appendChild(badge);
    }

    // Online indicator if user is online
    if (this.onlineUsers.has(user.id)) {
      const online = document.createElement('div');
      online.style.cssText = `
        position: absolute;
        bottom: 22px;
        right: 12px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #27ae60;
        border: 2px solid rgba(40, 40, 40, 0.95);
      `;
      item.appendChild(online);
    }

    item.appendChild(avatar);
    item.appendChild(name);

    item.onmouseenter = () => {
      item.style.background = 'rgba(255, 255, 255, 0.1)';
    };
    item.onmouseleave = () => {
      item.style.background = 'transparent';
    };
    item.onclick = () => this.openConversation(user, conversationId);

    this.contactsList.appendChild(item);
  }

  private getAvatarColor(fScore: number): string {
    if (fScore >= 70) return '#27ae60';
    if (fScore >= 30) return '#f39c12';
    return '#e74c3c';
  }

  async openConversation(user: User, conversationId: string | null): Promise<void> {
    // Update header
    const headerTitle = this.chatPanel.querySelector('.chat-header-title') as HTMLElement;
    headerTitle.textContent = user.name;

    // Clear messages
    this.messagesContainer.innerHTML = '';
    this.messages = [];

    if (conversationId) {
      this.currentConversationId = conversationId;
      await this.loadMessages(conversationId);
    } else {
      // Create new conversation when first message is sent
      this.currentConversationId = null;
      // Store user for later
      (this.chatPanel as any).pendingUser = user;
    }

    // Focus input
    this.messageInput.focus();
  }

  async loadMessages(conversationId: string): Promise<void> {
    try {
      const response = await ApiService.get<{ messages: Message[] }>(
        `/conversations/${conversationId}/messages?user_id=${this.currentUserId}`
      );
      this.messages = response.messages;
      this.renderMessages();
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }

  private renderMessages(): void {
    this.messagesContainer.innerHTML = '';
    for (const msg of this.messages) {
      this.addMessageToUI(msg);
    }
    this.scrollToBottom();
  }

  private appendNewMessage(message: Message): void {
    this.messages.push(message);
    this.addMessageToUI(message);
    this.scrollToBottom();
  }

  private addMessageToUI(message: Message): void {
    const isOwn = message.sender_id === this.currentUserId;

    const msgDiv = document.createElement('div');
    msgDiv.className = 'message';
    msgDiv.dataset.messageId = message.id;
    msgDiv.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: ${isOwn ? 'flex-end' : 'flex-start'};
      max-width: 85%;
      ${isOwn ? 'margin-left: auto;' : ''}
    `;

    // Sender name (for other's messages)
    if (!isOwn && message.sender_name) {
      const senderName = document.createElement('span');
      senderName.style.cssText = `
        font-size: 10px;
        color: #888;
        margin-bottom: 2px;
      `;
      senderName.textContent = message.sender_name;
      msgDiv.appendChild(senderName);
    }

    // Message bubble
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.style.cssText = `
      padding: 8px 12px;
      border-radius: 12px;
      background: ${isOwn ? '#3498db' : '#555'};
      color: #fff;
      font-size: 13px;
      word-wrap: break-word;
      position: relative;
    `;

    if (message.is_deleted) {
      bubble.style.fontStyle = 'italic';
      bubble.style.opacity = '0.6';
    }

    bubble.textContent = message.body;

    // Add edited indicator
    if (message.is_edited && !message.is_deleted) {
      const edited = document.createElement('span');
      edited.style.cssText = `
        font-size: 10px;
        color: rgba(255, 255, 255, 0.5);
        margin-left: 6px;
      `;
      edited.textContent = '(edited)';
      bubble.appendChild(edited);
    }

    // Context menu for own messages
    if (isOwn && !message.is_deleted) {
      bubble.style.cursor = 'pointer';
      bubble.oncontextmenu = (e) => {
        e.preventDefault();
        this.showMessageContextMenu(e, message);
      };
    }

    msgDiv.appendChild(bubble);

    // Timestamp
    const time = document.createElement('span');
    time.style.cssText = `
      font-size: 9px;
      color: #666;
      margin-top: 2px;
    `;
    const date = new Date(message.timestamp);
    time.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    msgDiv.appendChild(time);

    this.messagesContainer.appendChild(msgDiv);
  }

  private showMessageContextMenu(e: MouseEvent, message: Message): void {
    // Remove existing menu
    const existing = document.querySelector('.message-context-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.className = 'message-context-menu';
    menu.style.cssText = `
      position: fixed;
      left: ${e.clientX}px;
      top: ${e.clientY}px;
      background: rgba(40, 40, 40, 0.98);
      border: 1px solid #555;
      border-radius: 4px;
      padding: 4px 0;
      z-index: 2000;
    `;

    // Edit option
    const editBtn = document.createElement('button');
    editBtn.textContent = I18nService.t('chat.edit') || 'Edit';
    editBtn.style.cssText = `
      display: block;
      width: 100%;
      padding: 8px 16px;
      background: none;
      border: none;
      color: #fff;
      text-align: left;
      cursor: pointer;
      font-size: 13px;
    `;
    editBtn.onmouseenter = () => { editBtn.style.background = 'rgba(255,255,255,0.1)'; };
    editBtn.onmouseleave = () => { editBtn.style.background = 'none'; };
    editBtn.onclick = () => {
      menu.remove();
      this.editMessage(message);
    };

    // Delete option
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = I18nService.t('chat.delete') || 'Delete';
    deleteBtn.style.cssText = editBtn.style.cssText;
    deleteBtn.style.color = '#e74c3c';
    deleteBtn.onmouseenter = () => { deleteBtn.style.background = 'rgba(255,255,255,0.1)'; };
    deleteBtn.onmouseleave = () => { deleteBtn.style.background = 'none'; };
    deleteBtn.onclick = () => {
      menu.remove();
      this.deleteMessage(message);
    };

    menu.appendChild(editBtn);
    menu.appendChild(deleteBtn);
    document.body.appendChild(menu);

    // Close on click outside
    const closeMenu = (evt: MouseEvent) => {
      if (!menu.contains(evt.target as Node)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', closeMenu), 0);
  }

  private editMessage(message: Message): void {
    const newBody = prompt(
      I18nService.t('chat.editPrompt') || 'Edit message:',
      message.body
    );
    if (newBody && newBody.trim() && newBody !== message.body) {
      SocketService.emit(
        'message:edit',
        { message_id: message.id, body: newBody.trim() },
        (response: unknown) => {
          const result = response as { success: boolean; new_body?: string; error?: string };
          if (result.success && result.new_body) {
            this.updateMessageInUI(message.id, result.new_body, true);
          } else {
            console.error('Edit failed:', result.error);
          }
        }
      );
    }
  }

  private deleteMessage(message: Message): void {
    const confirm = window.confirm(
      I18nService.t('chat.deleteConfirm') || 'Delete this message?'
    );
    if (confirm) {
      SocketService.emit(
        'message:delete',
        { message_id: message.id },
        (response: unknown) => {
          const result = response as { success: boolean; error?: string };
          if (result.success) {
            this.markMessageDeleted(message.id);
          } else {
            console.error('Delete failed:', result.error);
          }
        }
      );
    }
  }

  private updateMessageInUI(messageId: string, newBody: string, isEdited: boolean): void {
    const msgDiv = this.messagesContainer.querySelector(`[data-message-id="${messageId}"]`);
    if (msgDiv) {
      const bubble = msgDiv.querySelector('.message-bubble');
      if (bubble) {
        bubble.textContent = newBody;
        if (isEdited) {
          const edited = document.createElement('span');
          edited.style.cssText = `
            font-size: 10px;
            color: rgba(255, 255, 255, 0.5);
            margin-left: 6px;
          `;
          edited.textContent = '(edited)';
          bubble.appendChild(edited);
        }
      }
    }
    // Update in messages array
    const msg = this.messages.find(m => m.id === messageId);
    if (msg) {
      msg.body = newBody;
      msg.is_edited = isEdited;
    }
  }

  private markMessageDeleted(messageId: string): void {
    const msgDiv = this.messagesContainer.querySelector(`[data-message-id="${messageId}"]`);
    if (msgDiv) {
      const bubble = msgDiv.querySelector('.message-bubble') as HTMLElement;
      if (bubble) {
        bubble.textContent = '[Message deleted]';
        bubble.style.fontStyle = 'italic';
        bubble.style.opacity = '0.6';
        bubble.oncontextmenu = null;
        bubble.style.cursor = 'default';
      }
    }
    // Update in messages array
    const msg = this.messages.find(m => m.id === messageId);
    if (msg) {
      msg.body = '[Message deleted]';
      msg.is_deleted = true;
    }
  }

  private sendMessage(): void {
    const body = this.messageInput.value.trim();
    if (!body) return;

    const pendingUser = (this.chatPanel as any).pendingUser as User | undefined;

    if (!this.currentConversationId && !pendingUser) {
      console.error('No conversation selected');
      return;
    }

    SocketService.emit(
      'message:send',
      {
        conversation_id: this.currentConversationId,
        other_user_id: pendingUser?.id,
        body: body,
      },
      (response: unknown) => {
        const result = response as { success: boolean; message?: Message; conversation_id?: string; error?: string };
        if (result.success && result.message) {
          this.appendNewMessage(result.message);
          this.messageInput.value = '';
          
          // Update conversation ID if it was a new conversation
          if (result.conversation_id && !this.currentConversationId) {
            this.currentConversationId = result.conversation_id;
            (this.chatPanel as any).pendingUser = undefined;
            this.loadConversations();
          }
        } else {
          console.error('Send failed:', result.error);
        }
      }
    );
  }

  private scrollToBottom(): void {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  addOnlineUser(user: User): void {
    this.onlineUsers.set(user.id, user);
    this.updateContactsList();
  }

  removeOnlineUser(userId: string): void {
    this.onlineUsers.delete(userId);
    this.updateContactsList();
  }

  show(): void {
    this.isVisible = true;
    this.container.style.transform = 'translateX(0)';
  }

  hide(): void {
    this.isVisible = false;
    this.container.style.transform = 'translateX(100%)';
  }

  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  isOpen(): boolean {
    return this.isVisible;
  }

  openWithUser(user: User): void {
    this.show();
    // Find existing conversation
    const existingConv = Array.from(this.conversations.values()).find(
      c => c.other_user.id === user.id
    );
    this.openConversation(user, existingConv?.id || null);
  }

  private showUnreadNotification(conversationId: string): void {
    // Find the conversation to get the sender name
    const conv = this.conversations.get(conversationId);
    const senderName = conv?.other_user.name || 'Someone';
    
    // Create floating notification
    const notification = document.createElement('div');
    notification.className = 'message-notification';
    notification.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(52, 152, 219, 0.95);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 2000;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = `💬 New message from ${senderName}`;
    notification.onclick = () => {
      notification.remove();
      if (conv) {
        this.show();
        this.openConversation(conv.other_user, conversationId);
      }
    };
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 5000);
  }

  destroy(): void {
    this.container.remove();
  }
}
