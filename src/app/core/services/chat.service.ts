import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface ChatMessage {
  id: number;
  senderId: string;
  receiverId?: string;
  message: string;
  sentAt: string;
  isRead: boolean;
  status?: 'sending' | 'sent' | 'failed';
  replyTo?: {
    id?: number;
    message: string;
    senderName?: string;
  };
}

export interface PaginatedResult<T> {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  data: T[];
}


export interface Conversation {
  userId: string;
  userName: string;
  userEmail: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
}


@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly baseUrl = `${environment.apiUrl}/Chat`;

  constructor(private _httpClient: HttpClient) { }


  createMessage(payload: { receiverId: string; message: string; replyTo?: { id?: number; message: string; senderName?: string } }): Observable<ChatMessage> {
    return this._httpClient.post<ChatMessage>(`${this.baseUrl}/send-message`, payload);
  }

  getConversations(): Observable<Conversation[]> {
    return this._httpClient.get<Conversation[]>(`${this.baseUrl}/conversations`);
  } 

  getConversation(senderId: string, receiverId: string, pageIndex = 1, pageSize = 50): Observable<PaginatedResult<ChatMessage>> {
    const params: any = {
      SenderId: senderId,
      ReceiverId: receiverId,
      PageIndex: String(pageIndex),
      PageSize: String(pageSize)
    };

    return this._httpClient.get<PaginatedResult<ChatMessage>>(`${this.baseUrl}/conversation`, { params });
  }

  getUnReadedMessages(): Observable<ChatMessage[]> {
    return this._httpClient.get<ChatMessage[]>(`${this.baseUrl}/unread-messages`);
  }

  getUnReadedMessagesCount(): Observable<any> {
    return this._httpClient.get(`${this.baseUrl}/unread-messages-count`);
  }

  markAsRead(otherUserId: string) {
    return this._httpClient.put(`${this.baseUrl}/mark-as-read/${otherUserId}`, {});
  }

  editMessage(payload: { messageId: number, newMessage: string }) {
    return this._httpClient.put(`${this.baseUrl}/edit-message`, payload);
  }

  deleteMessage(messageId: number) {
    return this._httpClient.delete(`${this.baseUrl}/delete-message/${messageId}`);
  }
}