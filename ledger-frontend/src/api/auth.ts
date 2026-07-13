import { api } from './client'

export interface AuthResponse {
  token: string
  email: string
}

export function register(email: string, password: string): Promise<AuthResponse> {
  return api<AuthResponse>('/auth/register', { method: 'POST', body: { email, password } })
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } })
}
