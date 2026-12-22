import { supabase } from '../lib/supabase'
import type { Game, GameDraft, GameStatus } from '../types/game'

const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

type GameRow = {
  id: string
  owner_id: string
  platform_id: string
  title: string
  description: string
  genre: string
  status: GameStatus
  rating: number
}

function isGameStatus(value: unknown): value is GameStatus {
  return value === 'planned' || value === 'playing' || value === 'completed'
}

function isGameRow(value: unknown): value is GameRow {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Record<string, unknown>

  return (
    typeof row.id === 'string' &&
    typeof row.platform_id === 'string' &&
    typeof row.title === 'string' &&
    typeof row.description === 'string' &&
    typeof row.genre === 'string' &&
    isGameStatus(row.status) &&
    typeof row.rating === 'number'
  )
}

function isGame(value: unknown): value is Game {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>

  return (
    typeof item.id === 'string' &&
    typeof item.platform === 'string' &&
    typeof item.title === 'string' &&
    typeof item.description === 'string' &&
    typeof item.genre === 'string' &&
    isGameStatus(item.status) &&
    typeof item.rating === 'number'
  )
}

function mapRowToGame(row: GameRow): Game {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    platform: row.platform_id,
    genre: row.genre,
    status: row.status,
    rating: row.rating,
  }
}

async function readApiError(response: Response, fallback: string): Promise<string> {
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
    // Ответ не в формате JSON
  }
  return `${fallback} (HTTP ${response.status})`
}

export async function getGames(signal?: AbortSignal): Promise<Game[]> {
  let query = supabase
    .from('games')
    .select('id, owner_id, platform_id, title, description, genre, status, rating')
    .order('created_at', { ascending: true })

  if (signal) {
    query = query.abortSignal(signal)
  }

  const { data, error } = await query

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }

  if (error) {
    throw new Error(`Не удалось загрузить игры: ${error.message}`)
  }

  if (!Array.isArray(data) || !data.every(isGameRow)) {
    throw new Error('Некорректный формат данных списка игр.')
  }

  return data.map(mapRowToGame)
}

export async function createGameViaApi(draft: GameDraft): Promise<Game> {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token

  if (!token) {
    throw new Error('Сессия не найдена. Выполните вход заново.')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/games`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(draft),
    })
  } catch {
    throw new Error('Сервер API недоступен. Убедитесь, что backend запущен.')
  }

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Не удалось создать игру'))
  }

  const data: unknown = await response.json()
  if (!isGame(data)) {
    throw new Error('Сервер вернул некорректный формат игры.')
  }

  return data
}

export async function updateGameInDb(id: string, draft: GameDraft): Promise<Game> {
  const { data, error } = await supabase
    .from('games')
    .update({
      platform_id: draft.platform,
      title: draft.title,
      description: draft.description,
      genre: draft.genre,
      status: draft.status,
      rating: draft.rating,
    })
    .eq('id', id)
    .select('id, owner_id, platform_id, title, description, genre, status, rating')
    .single()

  if (error) {
    throw new Error(`Ошибка при обновлении игры: ${error.message}`)
  }

  if (!isGameRow(data)) {
    throw new Error('Сервер вернул некорректную запись.')
  }

  return mapRowToGame(data)
}

export async function deleteGameInDb(id: string): Promise<void> {
  const { error } = await supabase.from('games').delete().eq('id', id)

  if (error) {
    throw new Error(`Ошибка при удалении игры: ${error.message}`)
  }
}