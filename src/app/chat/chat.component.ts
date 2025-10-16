import { Component, Input, OnDestroy, OnInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from "@angular/forms";
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Subject, of, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import * as signalR from '@microsoft/signalr';

import { ChatService, ChatMessage, Conversation } from '../core/services/chat.service';
import { NotificationService } from '../core/services/notification.service';
import { PaginatedResult as ModelPaginatedResult } from '../core/models/pagination.model';
import { AuthService } from '../core/services/auth.service';
import { StudentService } from '../core/services/student.service';
import { Student } from '../core/models/student.model';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  @Input() senderId!: string;
  @Input() receiverId?: string;
  @Input() pageIndex = 1;
  @Input() pageSize = 50;

  @ViewChild('messagesEnd') private messagesEnd!: ElementRef;
  @ViewChild('composerInput') private composerInput!: ElementRef;

  messages: ChatMessage[] = [];
  conversations: Conversation[] = [];
  selectedConversation: Conversation | null = null;
  menuOpenFor?: string | null = null;
  messageMenuFor?: number | null = null;
  editingMessageId?: number | null = null;
  editDraft = '';
  quotedMessage?: ChatMessage | null = null;

  searchTerm = '';
  searchResults: Student[] = [];
  searchError?: string;
  private search$ = new Subject<string>();

  draft = '';
  loading = false;
  sending = false;
  error?: string;
  isTyping = false;

  private destroy$ = new Subject<void>();
  private hubConnection!: signalR.HubConnection;


  notifications: any[] = [];
  loadingNotifications = false;
  useFirebaseNotifications = false;
  highlightedMessageId?: string | number | null = null;

  constructor(
    private _chatService: ChatService,
    private _auth: AuthService,
    private _studentService: StudentService,
    private _notificationService: NotificationService,
    private router: Router,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) { }

  // Whether the search box should be visible to the current user
  get showSearch(): boolean {
    // hide the search for Students
    return !this._auth.isStudent();
  }

  ngOnInit(): void {
    const uid = this._auth.getUserId();
    if (!uid) {
      this.error = 'Could not identify current user. Please log in again.';
      return;
    }
    this.senderId = uid;

    this.useFirebaseNotifications = !!(environment.firebase && Object.keys(environment.firebase).length > 0);

    this.setupStudentSearch();
    this.loadConversations();
    this.startSignalRConnection();
    this.loadNotifications();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.hubConnection) {
      this.hubConnection.stop().catch(err => console.error('Error stopping SignalR connection:', err));
    }
  }


  loadNotifications(): void {
    this.loadingNotifications = true;
    this._notificationService.getNotifications().subscribe({
      next: (res: any) => {

        let items: any[] = [];
        if (Array.isArray(res)) items = res;
        else if (res?.items && Array.isArray(res.items)) items = res.items;
        else if (res && typeof res === 'object') {

          try {
            items = Object.keys(res).map(k => ({ id: k, ...(res[k] ?? {}) }));
          } catch (e) {
            console.warn('Could not parse notifications response as object map', e, res);
            items = [];
          }
        }
        console.debug('Loaded notifications:', items);
        this.notifications = items;
        this.loadingNotifications = false;
      },
      error: () => {
        this.notifications = [];
        this.loadingNotifications = false;
      }
    });
  }

  markNotificationAsRead(notification: any): void {
    if (!notification) return;

    const id = notification.id ?? notification.notificationId ?? notification?.data?.id;
    if (!id) return;


    const local = this.notifications.find(n => n.id === id || n.notificationId === id || n === notification);
    if (local) local.isRead = true;
    this.cdr.detectChanges();

    this._notificationService.markNotificationAsRead(String(id)).subscribe({
      next: () => {
      },
      error: (err) => {
        if (local) local.isRead = false;
        console.error('Failed to mark notification read', err);
        this.cdr.detectChanges();
      }
    });
  }

  onNotificationClick(notification: any): void {
    if (!notification) return;
    const senderId = notification?.data?.senderId ?? notification?.data?.senderId;
    if (senderId) {
      const conversation = this.conversations.find(c => c.userId === senderId);
      if (conversation) this.selectConversation(conversation);
    }
    if (!notification.isRead) {
      this.markNotificationAsRead(notification);
    }
  }


  private setupStudentSearch(): void {
    this.search$.pipe(
      debounceTime(350),
      distinctUntilChanged(),
      switchMap(term => {
        if (!term || term.trim().length < 2) return of({ items: [], total: 0, page: 1, pageSize: 10 } as ModelPaginatedResult<Student>);
        return this._studentService.getStudents({ searchTerm: term, pageIndex: 1, pageSize: 10 }).pipe(
          // convert errors into a result object we can check in the subscriber
          catchError((err) => of({ items: [], total: 0, page: 1, pageSize: 10, __error: err } as any))
        );
      }),
      takeUntil(this.destroy$)
    ).subscribe((res: any) => {
      if (res && res.__error) {
        const err = res.__error as any;
        // show a friendly inline message for permission/network issues
        if (err?.status === 403) this.searchError = 'Search is not permitted for your account.';
        else this.searchError = 'Student search is temporarily unavailable.';
        this.searchResults = [];
      } else {
        this.searchError = undefined;
        this.searchResults = res.items ?? [];
      }
      this.cdr.detectChanges();
    });
  }

  onSearchInput(): void {
    this.search$.next(this.searchTerm);
  }

  selectStudent(student: Student): void {
    if (!student) return;
    this.error = undefined;
    this.getUserIdByStudentId(student.id).pipe(takeUntil(this.destroy$)).subscribe(userId => {
      if (!userId) {
        this.error = `Could not find a user account for ${student.name}.`;
        return;
      }
      this.receiverId = userId;
      let conversation = this.conversations.find(c => c.userId === userId);
      if (!conversation) {
        conversation = {
          userId: userId,
          userName: student.name,
          userEmail: student.email,
          lastMessage: 'New conversation started.',
          lastMessageAt: new Date().toISOString(),
          unreadCount: 0
        };
        this.conversations.unshift(conversation);
      }
      this.selectConversation(conversation);
      this.searchTerm = '';
      this.searchResults = [];
    });
  }

  private getUserIdByStudentId(studentId: number): Observable<string | null> {
    return this._auth.getUserIdByStudentId(studentId);
  }

  // --- Conversation Methods ---
  loadConversations(): void {
    this._chatService.getConversations().pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: Conversation[]) => {
        this.conversations = res;
        if (!this.receiverId && res.length > 0) {
          this.selectConversation(res[0]);
        }
      },
      error: () => { this.error = "Failed to load conversations." }
    });
  }

  // Conversations shown in the UI — when `searchTerm` is set we filter by student display name
  get displayedConversations(): Conversation[] {
    const term = (this.searchTerm || '').trim().toLowerCase();
    if (!term) return this.conversations;
    return this.conversations.filter(c => {
      const name = (c.userName || c.userEmail || '').toString().toLowerCase();
      return name.includes(term);
    });
  }

  selectConversation(conv: Conversation, targetMessageId?: string | number | null): void {
    if (!conv) return;
    this.selectedConversation = conv;
    this.receiverId = conv.userId;
    this.quotedMessage = null; // Clear quote when changing convo
    // set highlight target (if provided) and load history
    this.highlightedMessageId = targetMessageId ?? null;
    this.loadConversationHistory(this.highlightedMessageId);
    if (conv.unreadCount > 0) {
      this._chatService.markAsRead(conv.userId).subscribe(() => {
        const c = this.conversations.find(c => c.userId === conv.userId);
        if (c) c.unreadCount = 0;
      });
    }
  }

  loadConversationHistory(targetMessageId?: string | number | null | undefined): void {
    if (!this.receiverId) return;
    this.loading = true;
    this._chatService.getConversation(this.senderId, this.receiverId, this.pageIndex, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.messages = (res?.data || []).sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
          this.loading = false;
          // if there's a specific message to reveal, try to scroll to it
          if (targetMessageId) {
            // give the template a moment to render
            setTimeout(() => this.scrollToMessage(targetMessageId), 100);
          } else {
            this.scrollToBottom();
          }
        },
        error: (err) => {
          this.error = err?.message || 'Failed to load conversation';
          this.loading = false;
        }
      });
  }

  private scrollToMessage(messageId: string | number): void {
    try {
      const selector = `[data-message-id="${messageId}"]`;
      setTimeout(() => {
        const el = document.querySelector(selector) as HTMLElement | null;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          // fallback to bottom if specific message not found
          this.scrollToBottom();
        }
        // keep highlight visible briefly
        this.cdr.detectChanges();
        setTimeout(() => { this.highlightedMessageId = null; this.cdr.detectChanges(); }, 4000);
      }, 50);
    } catch (e) { this.scrollToBottom(); }
  }


  send(): void {
    const text = (this.draft || '').trim();
    if (!this.receiverId || !text || this.sending) return;

    this.sending = true;
    const realReceiverId = this.receiverId;
    const tempId = -1 * Date.now();
    const optimisticMessage: ChatMessage = {
      id: tempId,
      senderId: this.senderId,
      receiverId: realReceiverId,
      message: text,
      sentAt: new Date().toISOString(),
      isRead: false,
      status: 'sending'
    };

    if (this.quotedMessage) {
      optimisticMessage.replyTo = {
        id: this.quotedMessage.id,
        message: this.quotedMessage.message,
        senderName: this.quotedMessage.senderId === this.senderId ? 'You' : this.selectedConversation?.userName
      };
    }

    this.messages.push(optimisticMessage);
    this.scrollToBottom();
    this.draft = '';

    const replyPayload = optimisticMessage.replyTo ?? null;

    this.hubConnection.invoke('SendMessage', realReceiverId, text, replyPayload)
      .then(() => {

      })
      .catch((err) => {
        console.error('Error sending message via SignalR:', err);

        const msg = err && err.message ? String(err.message) : '';
        const methodMissing = msg.includes('Method does not exist') || msg.includes('NoSuchMethod') || msg.includes('does not exist');

        if (methodMissing) {

          this._chatService.createMessage({ receiverId: realReceiverId, message: text, replyTo: replyPayload ?? undefined })
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (saved) => {
                const idx = this.messages.findIndex(m => m.id === tempId);
                if (idx > -1) {

                  this.messages[idx] = { ...(saved as ChatMessage), status: 'sent' };
                } else {
                  this.messages.push({ ...(saved as ChatMessage), status: 'sent' });
                }
                this.cdr.detectChanges();
              },
              error: (e) => {
                console.error('REST fallback failed:', e);
                const msgIndex = this.messages.findIndex(m => m.id === tempId);
                if (msgIndex > -1) this.messages[msgIndex].status = 'failed';
                this.error = 'Message failed to send.';
                this.cdr.detectChanges();
              }
            });
        } else {

          const msgIndex = this.messages.findIndex(m => m.id === tempId);
          if (msgIndex > -1) {
            this.messages[msgIndex].status = 'failed';
          }
          this.error = 'Message failed to send.';
        }
      })
      .finally(() => {
        this.sending = false;
        this.quotedMessage = null;
        this.cdr.detectChanges();
      });
  }

  deleteMessage(msg: ChatMessage): void {
    if (!msg) return;
    if (msg.id < 0) {
      this.messages = this.messages.filter(m => m.id !== msg.id);
      return;
    }
    this._chatService.deleteMessage(msg.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.messages = this.messages.filter(m => m.id !== msg.id);
      },
      error: (err) => {
        console.error('Failed to delete message', err);
        this.error = 'Failed to delete message.';
      }
    });
  }


  openConversationMenu(conv: Conversation, event: MouseEvent): void {
    event.stopPropagation();
    this.menuOpenFor = this.menuOpenFor === conv.userId ? null : conv.userId;
  }

  closeConversationMenu(): void {
    this.menuOpenFor = null;
  }

  openMessageMenu(msg: ChatMessage, event: MouseEvent): void {
    event.stopPropagation();
    this.messageMenuFor = this.messageMenuFor === msg.id ? null : msg.id;
  }

  closeMessageMenu(): void {
    this.messageMenuFor = null;
  }


  startEditMessage(msg: ChatMessage): void {
    this.editingMessageId = msg.id;
    this.editDraft = msg.message;
    this.closeMessageMenu();
  }

  cancelEditMessage(): void {
    this.editingMessageId = null;
    this.editDraft = '';
  }

  submitEditMessage(msg: ChatMessage): void {
    if (!this.editDraft.trim() || !this.editingMessageId) return;
    this._chatService.editMessage({ messageId: this.editingMessageId, newMessage: this.editDraft })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedMessage) => {
          const index = this.messages.findIndex(m => m.id === msg.id);
          if (index > -1) {
            const updated = updatedMessage as Partial<ChatMessage>;
            this.messages[index] = { ...this.messages[index], ...updated };
            this.cdr.detectChanges();
          }
          this.cancelEditMessage();
        },
        error: () => this.error = "Failed to edit message."
      });
  }

  quoteMessage(msg: ChatMessage): void {
    this.quotedMessage = msg;
    this.closeMessageMenu();
    this.composerInput.nativeElement.focus();
  }

  cancelQuote(): void {
    this.quotedMessage = null;
  }


  private startSignalRConnection(): void {
    const hubBase = (environment.apiUrl || '').replace(/\/api\/?$/i, '');
    const hubUrl = hubBase ? `${hubBase}/chathub` : '/chathub';

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => this._auth.getToken() || '' })
      .withAutomaticReconnect()
      .build();

    this.hubConnection.start()
      .then(() => console.log('SignalR connection established.'))
      .catch(err => {
        console.error('SignalR connection error:', err);
        this.error = `Could not connect to the chat service.`;
      });

    this.hubConnection.on('ReceiveMessage', (message: ChatMessage) => {
      if (message.senderId === this.receiverId || message.senderId === this.senderId) {
        this.addOrUpdateMessage(message);
        this.scrollToBottom();
      }
    });

    this.hubConnection.on('ReceiveNotification', (notification: any) => {
      if (!notification) return;
      // normalize shape
      const id = notification.id ?? notification.notificationId ?? notification?.data?.id;
      notification.isRead = notification.isRead ?? false;
      // dedupe
      const exists = this.notifications.some(n => (n.id && id && n.id === id) || (n.notificationId && id && n.notificationId === id));
      if (!exists) {
        this.notifications.unshift(notification);
        this.cdr.detectChanges();
      }
    });

    this.hubConnection.on('UserTyping', (typingUserId: string, isTyping: boolean) => {
      if (typingUserId === this.receiverId) {
        this.isTyping = isTyping;
        this.cdr.detectChanges();
      }
    });
  }

  private addOrUpdateMessage(newMessage: ChatMessage): void {
    const optimisticIndex = this.messages.findIndex(m => m.status === 'sending' && m.message === newMessage.message);
    if (optimisticIndex > -1) {
      this.messages[optimisticIndex] = { ...newMessage, status: 'sent' };
      return;
    }
    const existingIndex = this.messages.findIndex(m => m.id === newMessage.id);
    if (existingIndex > -1) {
      this.messages[existingIndex] = { ...this.messages[existingIndex], ...newMessage, status: 'sent' };
    } else {
      this.messages.push({ ...newMessage, status: 'sent' });
    }
  }

  private scrollToBottom(): void {
    try {
      setTimeout(() => this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch { }
  }


  confirmDeleteMessage(msg: ChatMessage): void {

    const ok = confirm('Delete this message?');
    if (ok) this.deleteMessage(msg);
  }

  viewMessageInfo(msg: ChatMessage): void {

    alert(`Message from: ${msg.senderId}\nSent: ${msg.sentAt}\nStatus: ${msg.status}`);
  }

  viewConversationDetails(conv: Conversation): void {

    this.router.navigate(['/students', conv.userId]).catch(() => { });
    this.closeConversationMenu();
  }

  editConversation(conv: Conversation): void {

    const newName = prompt('Edit contact name', conv.userName || '');
    if (newName !== null) conv.userName = newName;
    this.closeConversationMenu();
  }
}