import { supabase } from '../lib/supabase'
import type { GameNote } from '../types/gameNote'

type GameNoteRow = {
  id: string
  game_id: string
  owner_id: string
  content: string
  created_at: string
}

function isGameNoteRow(value: unknown): value is GameNoteRow {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Record<string, unknown>

  return (
    typeof row.id === 'string' &&
    typeof row.game_id === 'string' &&
    typeof row.owner_id === 'string' &&
    typeof row.content === 'string' &&
    typeof row.created_at === 'string'
  )
}

function mapRowToNote(row: GameNoteRow): GameNote {
  return {
    id: row.id,
    gameId: row.game_id,
    content: row.content,
    createdAt: row.created_at,
  }
}

export async function getGameNotes(
  gameId: string,
  signal?: AbortSignal
): Promise<GameNote[]> {
  let query = supabase
    .from('game_notes')
    .select('id, game_id, owner_id, content, created_at')
    .eq('game_id', gameId)
    .order('created_at', { ascending: false })

  if (signal) {
    query = query.abortSignal(signal)
  }

  const { data, error } = await query

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }

  if (error) {
    throw new Error(`Не удалось загрузить заметки: ${error.message}`)
  }

  if (!Array.isArray(data) || !data.every(isGameNoteRow)) {
    throw new Error('Некорректный формат данных заметок.')
  }

  return data.map(mapRowToNote)
}

export async function createGameNote(
  gameId: string,
  content: string,
  userId: string
): Promise<GameNote> {
  const { data, error } = await supabase
    .from('game_notes')
    .insert({
      game_id: gameId,
      owner_id: userId,
      content,
    })
    .select('id, game_id, owner_id, content, created_at')
    .single()

  if (error) {
    throw new Error(`Не удалось сохранить заметку: ${error.message}`)
  }

  if (!isGameNoteRow(data)) {
    throw new Error('Сервер вернул некорректную заметку.')
  }

  return mapRowToNote(data)
}

export async function deleteGameNote(noteId: string): Promise<void> {
  const { error } = await supabase
    .from('game_notes')
    .delete()
    .eq('id', noteId)

  if (error) {
    throw new Error(`Не удалось удалить заметку: ${error.message}`)
  }
}