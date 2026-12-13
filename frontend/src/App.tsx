import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { useAuth } from './hooks/useAuth'
import { AuthPage } from './pages/AuthPage'
import { EditGamePage } from './pages/EditGamePage'
import { GameDetailsPage } from './pages/GameDetailsPage'
import { GamesPage } from './pages/GamesPage'
import { NewGamePage } from './pages/NewGamePage'
import { NotFoundPage } from './pages/NotFoundPage'
import {
  createGameInDb,
  deleteGameInDb,
  getGames,
  updateGameInDb,
} from './services/games'
import type { Game, GameDraft } from './types/game'
import './App.css'

export default function App() {
  const { user, loading: authLoading, signOut } = useAuth()
  const [games, setGames] = useState<Game[]>([])
  const [gamesLoading, setGamesLoading] = useState(false)
  const [gamesError, setGamesError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) {
      setGames([])
      setGamesError('')
      setGamesLoading(false)
      return
    }

    const controller = new AbortController()
    let active = true

    setGamesLoading(true)
    setGamesError('')

    getGames(controller.signal)
      .then((data) => {
        if (active) {
          setGames(data)
          setGamesLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        setGamesError(err instanceof Error ? err.message : 'Ошибка загрузки списка игр.')
        setGamesLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [userId, reloadKey])

  const retryLoadGames = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  async function createGame(draft: GameDraft): Promise<string> {
    if (!userId) throw new Error('Необходимо войти в аккаунт.')
    const created = await createGameInDb(draft, userId)
    setGames((current) => [...current, created])
    return created.id
  }

  async function updateGame(id: string, draft: GameDraft): Promise<void> {
    const updated = await updateGameInDb(id, draft)
    setGames((current) =>
      current.map((game) => (game.id === id ? updated : game))
    )
  }

  async function deleteGame(id: string): Promise<void> {
    await deleteGameInDb(id)
    setGames((current) => current.filter((game) => game.id !== id))
  }

  if (authLoading) {
    return (
      <div className="app">
        <p>Проверка сессии пользователя...</p>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        element={
          <AppLayout
            userEmail={user?.email ?? null}
            onSignOut={signOut}
          />
        }
      >
        <Route
          index
          element={<Navigate to={user ? '/games' : '/login'} replace />}
        />
        <Route
          path="login"
          element={user ? <Navigate to="/games" replace /> : <AuthPage />}
        />
        <Route
          path="games"
          element={
            user ? (
              <GamesPage
                games={games}
                loading={gamesLoading}
                error={gamesError}
                onRetry={retryLoadGames}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="games/new"
          element={
            user ? (
              <NewGamePage onCreate={createGame} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="games/:id"
          element={
            user ? (
              <GameDetailsPage
                games={games}
                loading={gamesLoading}
                userId={user.id}
                onDelete={deleteGame}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="games/:id/edit"
          element={
            user ? (
              <EditGamePage
                games={games}
                loading={gamesLoading}
                onUpdate={updateGame}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}