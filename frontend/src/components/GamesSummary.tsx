import { useSummary } from '../hooks/useSummary'

type GamesSummaryProps = {
  syncKey: string
}

export function GamesSummary({ syncKey }: GamesSummaryProps) {
  const { load, apiOnline, retry } = useSummary(syncKey)

  return (
    <section className="summary-panel" aria-label="Сводка по коллекции">
      <div className="summary-header">
        <div className="summary-title-row">
          <h2>Сводка коллекции (API)</h2>
          <span
            className={
              apiOnline === true
                ? 'api-badge online'
                : apiOnline === false
                ? 'api-badge offline'
                : 'api-badge'
            }
          >
            {apiOnline === true
              ? 'API: доступен'
              : apiOnline === false
              ? 'API: недоступен'
              : 'API: проверка...'}
          </span>
        </div>
        <button
          type="button"
          className="button-reset"
          onClick={retry}
          disabled={load.status === 'loading'}
        >
          Обновить сводку
        </button>
      </div>

      {load.status === 'loading' && (
        <p className="status-message" role="status">
          Считаем сводку на сервере...
        </p>
      )}

      {load.status === 'error' && (
        <div className="network-error-box">
          <p role="alert">{load.message}</p>
          <button type="button" className="button-retry" onClick={retry}>
            Повторить запрос
          </button>
        </div>
      )}

      {load.status === 'success' && (
        <div className="summary-body">
          <div className="summary-cards">
            <div className="summary-card">
              <span className="summary-label">Всего игр</span>
              <strong className="summary-value">{load.data.totalGames}</strong>
            </div>
            <div className="summary-card">
              <span className="summary-label">Пройдено</span>
              <strong className="summary-value">
                {load.data.byStatus.completed} ({load.data.completionRate}%)
              </strong>
            </div>
            <div className="summary-card">
              <span className="summary-label">Средняя оценка</span>
              <strong className="summary-value">
                {load.data.averageRating !== null
                  ? `${load.data.averageRating} / 10`
                  : '—'}
              </strong>
            </div>
            <div className="summary-card">
              <span className="summary-label">Заметок в дневнике</span>
              <strong className="summary-value">{load.data.totalNotes}</strong>
            </div>
          </div>

          <div className="summary-details">
            <p>
              <strong>По статусам:</strong> в планах — {load.data.byStatus.planned},
              в процессе — {load.data.byStatus.playing},
              пройдено — {load.data.byStatus.completed}.
            </p>

            {load.data.byPlatform.length > 0 && (
              <p>
                <strong>По платформам:</strong>{' '}
                {load.data.byPlatform
                  .map((p) => `${p.platformName}: ${p.count}`)
                  .join(' · ')}
              </p>
            )}

            {load.data.topGame && (
              <p>
                <strong>Лучшая оценка:</strong> {load.data.topGame.title} (
                {load.data.topGame.rating} / 10)
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}