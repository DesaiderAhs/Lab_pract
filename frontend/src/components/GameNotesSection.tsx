import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  createGameNote,
  deleteGameNote,
  getGameNotes,
} from '../services/gameNotes'
import type { GameNote } from '../types/gameNote'

type GameNotesSectionProps = {
  gameId: string
  userId: string
}

function formatNoteDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function GameNotesSection({ gameId, userId }: GameNotesSectionProps) {
  const [notes, setNotes] = useState<GameNote[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setLoadError('')

    getGameNotes(gameId, controller.signal)
      .then((data) => {
        if (active) {
          setNotes(data)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        setLoadError(
          err instanceof Error ? err.message : 'Ошибка загрузки заметок.'
        )
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [gameId, attempt])

  async function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError('')

    const trimmed = content.trim()
    if (trimmed.length === 0 || trimmed.length > 500) {
      setSubmitError('Заметка должна содержать от 1 до 500 символов.')
      return
    }

    setSaving(true)
    try {
      const created = await createGameNote(gameId, trimmed, userId)
      setNotes((current) => [created, ...current])
      setContent('')
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Не удалось сохранить заметку.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteNote(noteId: string) {
    setDeletingId(noteId)
    setDeleteError('')

    try {
      await deleteGameNote(noteId)
      setNotes((current) => current.filter((note) => note.id !== noteId))
    } catch (err: unknown) {
      setDeleteError(
        err instanceof Error ? err.message : 'Не удалось удалить заметку.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="notes-section">
      <h2>Дневник прохождения (заметки)</h2>

      <form className="note-form" onSubmit={handleAddNote} noValidate>
        {submitError && (
          <p className="form-error" role="alert">
            {submitError}
          </p>
        )}

        <label htmlFor="note-content">Новая заметка (до 500 символов)</label>
        <textarea
          id="note-content"
          rows={3}
          placeholder="Например: Прошёл босса на Скеллиге, собрал сет школы Волка..."
          value={content}
          disabled={saving}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="note-form-footer">
          <span className="note-counter">{content.trim().length} / 500</span>
          <button type="submit" className="button-link" disabled={saving}>
            {saving ? 'Сохранение...' : 'Добавить заметку'}
          </button>
        </div>
      </form>

      {deleteError && (
        <p className="form-error" role="alert">
          {deleteError}
        </p>
      )}

      {loading ? (
        <p className="status-message" role="status">
          Загружаем заметки...
        </p>
      ) : loadError ? (
        <div className="network-error-box">
          <p role="alert">{loadError}</p>
          <button
            type="button"
            className="button-retry"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Повторить загрузку
          </button>
        </div>
      ) : notes.length === 0 ? (
        <p className="notes-empty">
          Заметок к этой игре пока нет. Добавьте первую запись выше.
        </p>
      ) : (
        <ul className="notes-list">
          {notes.map((note) => (
            <li key={note.id} className="note-item">
              <div className="note-item-header">
                <time dateTime={note.createdAt}>
                  {formatNoteDate(note.createdAt)}
                </time>
                <button
                  type="button"
                  className="button-danger-small"
                  disabled={deletingId === note.id}
                  onClick={() => void handleDeleteNote(note.id)}
                >
                  {deletingId === note.id ? 'Удаление...' : 'Удалить'}
                </button>
              </div>
              <p className="note-item-text">{note.content}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}