import { supabase } from '../lib/supabase'
import type { Game, GameDraft, GameStatus } from '../types/game'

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

export async function createGameInDb(draft: GameDraft, userId: string): Promise<Game> {
  const { data, error } = await supabase
    .from('games')
    .insert({
      owner_id: userId,
      platform_id: draft.platform,
      title: draft.title,
      description: draft.description,
      genre: draft.genre,
      status: draft.status,
      rating: draft.rating,
    })
    .select('id, owner_id, platform_id, title, description, genre, status, rating')
    .single()

  if (error) {
    throw new Error(`Ошибка при создании игры: ${error.message}`)
  }

  if (!isGameRow(data)) {
    throw new Error('Сервер вернул некорректную запись.')
  }

  return mapRowToGame(data)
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