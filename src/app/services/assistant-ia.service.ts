import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

interface AssistantConfigResponse {
  success: boolean;
  data?: {
    agentId: string | null;
    enabled: boolean;
    serverAuthEnabled: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AssistantIaService {
  private readonly baseUrl = 'http://localhost:3000/api/assistant/convai';

  constructor(private http: HttpClient) {}

  getConversationToken(): Observable<string> {
    return this.http.get(`${this.baseUrl}/conversation-token`, { responseType: 'text' });
  }

  getSignedUrl(): Observable<string> {
    return this.http.get(`${this.baseUrl}/signed-url`, { responseType: 'text' });
  }

  getPublicConfig(): Observable<AssistantConfigResponse> {
    return this.http.get<AssistantConfigResponse>(`${this.baseUrl}/public-config`);
  }
}
