import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { GameNotesSection } from '../components/GameNotesSection'
import type { Game } from '../types/game'

type GameDetailsPageProps = {
  games: Game[]
  loading: boolean
  userId: string
  onDelete: (id: string) => Promise<void>
}

const statusLabels: Record<string, string> = {
  planned: 'В планах',
  playing: 'В процессе',
  completed: 'Пройдено',
}

export function GameDetailsPage({
  games,
  loading,
  userId,
  onDelete,
}: GameDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  if (loading) {
    return <p>Загрузка карточки игры...</p>
  }

  const game = games.find((item) => item.id === id)

  if (!game) {
    return (
      <section className="error-block">
        <h1>Игра не найдена</h1>
        <p>Запись с идентификатором «{id}» отсутствует в вашем каталоге.</p>
        <Link to="/games">Вернуться к списку игр</Link>
      </section>
    )
  }

  return (
    <section className="details-block">
      <h1>{game.title}</h1>
      <p className="details-desc">{game.description}</p>

      <div className="details-info">
        <p><strong>Жанр:</strong> {game.genre}</p>
        <p><strong>Платформа:</strong> {game.platform}</p>
        <p><strong>Статус:</strong> {statusLabels[game.status]}</p>
        <p><strong>Личная оценка:</strong> {game.rating} / 10</p>
      </div>

      {deleteError && <p className="form-error" role="alert">{deleteError}</p>}

      <div className="details-actions">
        <Link to={`/games/${game.id}/edit`} className="button-link">
          Редактировать
        </Link>
        <button
          type="button"
          className="button-danger"
          disabled={deleting}
          onClick={async () => {
            if (!window.confirm(`Удалить игру «${game.title}» и все её заметки?`)) return
            setDeleting(true)
            setDeleteError('')
            try {
              await onDelete(game.id)
              navigate('/games', { replace: true })
            } catch (err: unknown) {
              setDeleteError(err instanceof Error ? err.message : 'Ошибка удаления.')
              setDeleting(false)
            }
          }}
        >
          {deleting ? 'Удаление...' : 'Удалить'}
        </button>
        <Link to="/games" className="back-link">← Назад к списку</Link>
      </div>

      <GameNotesSection gameId={game.id} userId={userId} />
    </section>
  )
}