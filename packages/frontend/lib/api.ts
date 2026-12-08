const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem('hy4_token')
}

export function setToken(token: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem('hy4_token', token)
}

export function clearToken() {
  if (typeof window !== 'undefined') window.localStorage.removeItem('hy4_token')
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_URL}${path}`, { ...init, headers })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`${response.status}: ${text}`)
  }
  return response.json() as Promise<T>
}

export const api = {
  getPosts: (page = 1) => request<{ items: any[]; total: number }>(`/posts?page=${page}`),
  getPost: (id: string) => request<any>(`/posts/${id}`),
  getTips: (address?: string) => request<{ items: any[] }>(`/tips${address ? `?address=${address}` : ''}`),
  getStakes: (address: string) => request<{ items: any[] }>(`/stakes/${address}`),
  getAdminOverview: () => request<any>('/admin/overview'),
  getNonce: (address: string) => request<{ message: string; nonce: string }>(`/auth/nonce?address=${address}`),
  verify: (body: { message: string; signature: string }) =>
    request<{ token: string; user: { id: string; address: string } }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createPost: (title: string, content: string) =>
    request<any>('/posts', { method: 'POST', body: JSON.stringify({ title, content }) }),
}
