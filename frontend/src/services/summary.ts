import { supabase } from '../lib/supabase'
import type { ApiHealth, GamesSummary, PlatformStat } from '../types/summary'

const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

function isPlatformStat(value: unknown): value is PlatformStat {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.platformId === 'string' &&
    typeof item.platformName === 'string' &&
    typeof item.count === 'number'
  )
}

function isGamesSummary(value: unknown): value is GamesSummary {
  if (typeof value !== 'object' || value === null) return false
  const obj = value as Record<string, unknown>

  if (typeof obj.byStatus !== 'object' || obj.byStatus === null) return false
  const byStatus = obj.byStatus as Record<string, unknown>

  const validTopGame =
    obj.topGame === null ||
    (typeof obj.topGame === 'object' &&
      obj.topGame !== null &&
      typeof (obj.topGame as Record<string, unknown>).id === 'string' &&
      typeof (obj.topGame as Record<string, unknown>).title === 'string' &&
      typeof (obj.topGame as Record<string, unknown>).rating === 'number')

  return (
    typeof obj.totalGames === 'number' &&
    typeof byStatus.planned === 'number' &&
    typeof byStatus.playing === 'number' &&
    typeof byStatus.completed === 'number' &&
    typeof obj.completionRate === 'number' &&
    (obj.averageRating === null || typeof obj.averageRating === 'number') &&
    typeof obj.totalNotes === 'number' &&
    Array.isArray(obj.byPlatform) &&
    obj.byPlatform.every(isPlatformStat) &&
    validTopGame
  )
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof (body as Record<string, unknown>).error === 'string'
    ) {
      return (body as Record<string, unknown>).error as string
    }
  } catch {
    
  }
  return `${fallback} (HTTP ${response.status})`
}

export async function checkApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const response = await fetch(`${apiBaseUrl}/api/health`, {
    signal,
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'API недоступен'))
  }

  const data: unknown = await response.json()
  if (
    typeof data !== 'object' ||
    data === null ||
    (data as Record<string, unknown>).status !== 'ok' ||
    typeof (data as Record<string, unknown>).service !== 'string' ||
    typeof (data as Record<string, unknown>).timestamp !== 'string'
  ) {
    throw new Error('Неверный формат ответа /api/health.')
  }

  return data as ApiHealth
}

export async function getGamesSummary(signal?: AbortSignal): Promise<GamesSummary> {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token

  if (!token) {
    throw new Error('Сессия не найдена. Выполните вход заново.')
  }

  const response = await fetch(`${apiBaseUrl}/api/summary`, {
    signal,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось получить сводку'))
  }

  const data: unknown = await response.json()
  if (!isGamesSummary(data)) {
    throw new Error('Некорректный формат сводки от сервера.')
  }

  return data
}