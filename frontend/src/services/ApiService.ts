/**
 * API service for REST endpoints
 */
import { config } from '../config';

export interface User {
  id: string;
  name: string;
  f_score: number;
  language: string;
  has_vip_access: boolean;
}

export interface Session {
  id: string;
  user_id: string;
  environment_id: string;
  environment_name: string;
  position_x: number;
  position_y: number;
}

export interface SelectUserResponse {
  user: User;
  session: Session;
}

export interface ApiError {
  error: string;
  message: string;
  detail?: unknown;
}

class ApiServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.apiUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.message || `HTTP error ${response.status}`);
    }

    return response.json();
  }

  /**
   * Generic GET request
   */
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  /**
   * Get list of available users
   */
  async getUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  /**
   * Get a specific user
   */
  async getUser(userId: string): Promise<User> {
    return this.request<User>(`/users/${userId}`);
  }

  /**
   * Select a user and create a session
   */
  async selectUser(userId: string, language: string): Promise<SelectUserResponse> {
    return this.request<SelectUserResponse>(`/users/${userId}/select`, {
      method: 'POST',
      body: JSON.stringify({ language }),
    });
  }

  /**
   * Update user's preferred language
   */
  async updateLanguage(userId: string, language: string): Promise<User> {
    return this.request<User>(`/users/${userId}/language`, {
      method: 'PATCH',
      body: JSON.stringify({ language }),
    });
  }
}

export const ApiService = new ApiServiceClass();
