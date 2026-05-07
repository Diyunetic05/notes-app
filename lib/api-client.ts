export interface Note {
    id: number;
    title: string;
    content: string;
    user_id: number;
}

interface GetNotesResponse {
    notes: Note[];
}

interface MessageResponse {
    message: string;
}

const API_BASE = 'http://localhost:3000';

class ApiClient {
    private async request<T>(
        endpoint: string,
        options?: RequestInit
    ): Promise<T> {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') || sessionStorage.getItem('token') : null;

        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': token }),
                ...options?.headers,
            },
            ...options,
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || 'Something went wrong');
        }

        return response.json();
    }

    async getNotes(): Promise<Note[]> {
        const response = await this.request<GetNotesResponse>('/notes');
        return response.notes;
    }

    async createNote(data: { title: string; content: string }): Promise<MessageResponse> {
        return this.request<MessageResponse>('/notes', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateNote(id: number, data: { title: string; content: string }): Promise<MessageResponse> {
        return this.request<MessageResponse>(`/notes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteNote(id: number): Promise<MessageResponse> {
        return this.request<MessageResponse>(`/notes/${id}`, {
            method: 'DELETE',
        });
    }

    async login(email: string, password: string): Promise<{ token: string; message: string; role: string }> {
        return this.request<{ token: string; message: string; role: string }>('/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    async signup(email: string, password: string): Promise<{ message: string; role: string }> {
        return this.request<{ message: string; role: string }>('/signup', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    async getProfile(): Promise<{ message: string; user: { id: number; email: string; role: string } }> {
        return this.request<{ message: string; user: { id: number; email: string; role: string } }>('/me');
    }
}

export const apiClient = new ApiClient();