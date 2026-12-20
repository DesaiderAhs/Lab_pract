import { useState } from 'react'
import { Link } from 'react-router'
import { GameCard } from '../components/GameCard'
import { usePlatforms } from '../hooks/usePlatforms'
import type { Game, GameStatus } from '../types/game'
import { GamesSummary } from '../components/GamesSummary'

type GamesPageProps = {
  games: Game[]
  loading: boolean
  error: string
  onRetry: () => void
}

export function GamesPage({ games, loading, error, onRetry }: GamesPageProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<GameStatus | 'all'>('all')
  const [platform, setPlatform] = useState<string>('all')

  const { load: platformsLoad } = usePlatforms()
  const platforms = platformsLoad.status === 'success' ? platformsLoad.data : []

  const normalizedQuery = search.trim().toLowerCase()
  const hasActiveFilters =
    normalizedQuery !== '' || status !== 'all' || platform !== 'all'

  const visibleGames = games.filter((game) => {
    const matchesStatus = status === 'all' || game.status === status
    const matchesPlatform = platform === 'all' || game.platform === platform
    const matchesSearch =
      normalizedQuery === '' ||
      game.title.toLowerCase().includes(normalizedQuery) ||
      game.genre.toLowerCase().includes(normalizedQuery)

    return matchesStatus && matchesPlatform && matchesSearch
  })

  const summarySyncKey = games
    .map((g) => `${g.id}:${g.status}:${g.rating}:${g.platform}`)
    .join('|')
  
  function resetFilters() {
    setSearch('')
    setStatus('all')
    setPlatform('all')
  }

  return (
    <section>
      <div className="page-header">
        <h1>Моя коллекция игр</h1>
        <Link to="/games/new" className="button-link">Добавить игру</Link>
      </div>

      <GamesSummary syncKey={summarySyncKey}/>

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="game-search">Поиск:</label>
          <input
            id="game-search"
            type="search"
            placeholder="Название или жанр..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="status-filter">Статус:</label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => {
              const val = e.target.value
              if (
                val === 'all' ||
                val === 'planned' ||
                val === 'playing' ||
                val === 'completed'
              ) {
                setStatus(val)
              }
            }}
          >
            <option value="all">Все</option>
            <option value="planned">В планах</option>
            <option value="playing">В процессе</option>
            <option value="completed">Пройдено</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="platform-filter">Платформа:</label>
          <select
            id="platform-filter"
            value={platform}
            disabled={platformsLoad.status !== 'success'}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="all">Все платформы</option>
            {platforms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button type="button" className="button-reset" onClick={resetFilters}>
            Сбросить фильтры
          </button>
        )}
      </div>

      {!loading && !error && games.length > 0 && (
        <p className="results-counter">
          Показано игр: {visibleGames.length} из {games.length}
        </p>
      )}

      {loading ? (
        <p>Загружаем вашу коллекцию игр из базы данных...</p>
      ) : error ? (
        <div className="network-error-box">
          <p role="alert">{error}</p>
          <button type="button" className="button-retry" onClick={onRetry}>
            Повторить загрузку
          </button>
        </div>
      ) : games.length === 0 ? (
        <p>В вашей коллекции пока нет игр. Нажмите «Добавить игру», чтобы создать первую запись!</p>
      ) : visibleGames.length === 0 ? (
        <p>По выбранным параметрам игр не найдено.</p>
      ) : (
        <div className="game-list">
          {visibleGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </section>
  )
}