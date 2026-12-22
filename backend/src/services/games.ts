import type { SupabaseClient } from '@supabase/supabase-js'
import type { GameStatus } from './summary.js'

export type CreateGameInput = {
  title: string
  description: string
  platform: string
  genre: string
  status: GameStatus
  rating: number
}

export type GameDto = {
  id: string
  title: string
  description: string
  platform: string
  genre: string
  status: GameStatus
  rating: number
}

type CreatedGameRow = {
  id: string
  platform_id: string
  title: string
  description: string
  genre: string
  status: GameStatus
  rating: number
}

export class HttpError extends Error {
  statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

const allowedStatuses = new Set<GameStatus>(['planned', 'playing', 'completed'])

export function validateGameInput(body: unknown): CreateGameInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'Тело запроса должно быть JSON-объектом.')
  }

  const raw = body as Record<string, unknown>

  if (typeof raw.title !== 'string') {
    throw new HttpError(400, 'Поле title должно быть строкой.')
  }
  const title = raw.title.trim()
  if (title.length < 3 || title.length > 100) {
    throw new HttpError(400, 'Название игры должно содержать от 3 до 100 символов.')
  }

  if (typeof raw.genre !== 'string') {
    throw new HttpError(400, 'Поле genre должно быть строкой.')
  }
  const genre = raw.genre.trim()
  if (genre.length === 0) {
    throw new HttpError(400, 'Укажите жанр игры.')
  }

  if (typeof raw.platform !== 'string') {
    throw new HttpError(400, 'Поле platform должно быть строкой.')
  }
  const platform = raw.platform.trim()
  if (platform.length === 0) {
    throw new HttpError(400, 'Выберите платформу.')
  }

  let description = ''
  if (raw.description !== undefined) {
    if (typeof raw.description !== 'string') {
      throw new HttpError(400, 'Поле description должно быть строкой.')
    }
    description = raw.description.trim()
  }

  if (typeof raw.status !== 'string' || !allowedStatuses.has(raw.status as GameStatus)) {
    throw new HttpError(
      400,
      'Недопустимый статус. Разрешены: planned, playing, completed.'
    )
  }

  if (
    typeof raw.rating !== 'number' ||
    !Number.isInteger(raw.rating) ||
    raw.rating < 1 ||
    raw.rating > 10
  ) {
    throw new HttpError(400, 'Оценка должна быть целым числом от 1 до 10.')
  }

  return {
    title,
    description,
    platform,
    genre,
    status: raw.status as GameStatus,
    rating: raw.rating,
  }
}

export async function createGame(
  supabase: SupabaseClient,
  userId: string,
  input: CreateGameInput
): Promise<GameDto> {
  const { data: platformRow, error: platformError } = await supabase
    .from('platforms')
    .select('id')
    .eq('id', input.platform)
    .maybeSingle()

  if (platformError) {
    throw new Error(`Ошибка проверки платформы: ${platformError.message}`)
  }

  if (!platformRow) {
    throw new HttpError(400, `Платформа «${input.platform}» не найдена в справочнике.`)
  }

  const { data, error } = await supabase
    .from('games')
    .insert({
      owner_id: userId,
      platform_id: input.platform,
      title: input.title,
      description: input.description,
      genre: input.genre,
      status: input.status,
      rating: input.rating,
    })
    .select('id, platform_id, title, description, genre, status, rating')
    .single()

  if (error) {
    if (error.code === '23503' || error.code === '23514') {
      throw new HttpError(400, `Данные не прошли проверку базы: ${error.message}`)
    }
    throw new Error(`Ошибка создания игры: ${error.message}`)
  }

  const row = data as CreatedGameRow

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