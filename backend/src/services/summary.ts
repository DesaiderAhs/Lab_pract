import type { SupabaseClient } from '@supabase/supabase-js'

export type GameStatus = 'planned' | 'playing' | 'completed'

export type PlatformStat = {
  platformId: string
  platformName: string
  count: number
}

export type GamesSummary = {
  totalGames: number
  byStatus: {
    planned: number
    playing: number
    completed: number
  }
  completionRate: number
  averageRating: number | null
  totalNotes: number
  byPlatform: PlatformStat[]
  topGame: {
    id: string
    title: string
    rating: number
  } | null
}

type GameRow = {
  id: string
  title: string
  platform_id: string
  status: GameStatus
  rating: number
}

type PlatformRow = {
  id: string
  name: string
}

export async function calculateGamesSummary(
  supabase: SupabaseClient,
  statusFilter?: GameStatus
): Promise<GamesSummary> {
  let gamesQuery = supabase
    .from('games')
    .select('id, title, platform_id, status, rating')

  if (statusFilter) {
    gamesQuery = gamesQuery.eq('status', statusFilter)
  }

  const [gamesRes, platformsRes, notesRes] = await Promise.all([
    gamesQuery,
    supabase.from('platforms').select('id, name').order('name'),
    supabase.from('game_notes').select('id, game_id'),
  ])

  if (gamesRes.error) {
    throw new Error(`Ошибка загрузки игр: ${gamesRes.error.message}`)
  }
  if (platformsRes.error) {
    throw new Error(`Ошибка загрузки платформ: ${platformsRes.error.message}`)
  }
  if (notesRes.error) {
    throw new Error(`Ошибка загрузки заметок: ${notesRes.error.message}`)
  }

  const games = (gamesRes.data ?? []) as GameRow[]
  const platforms = (platformsRes.data ?? []) as PlatformRow[]
  const notes = (notesRes.data ?? []) as { id: string; game_id: string }[]

  const gameIds = new Set(games.map((g) => g.id))
  const matchingNotesCount = notes.filter((n) => gameIds.has(n.game_id)).length

  const byStatus = {
    planned: 0,
    playing: 0,
    completed: 0,
  }

  const platformNames = new Map(platforms.map((p) => [p.id, p.name]))
  const platformCounts = new Map<string, number>()

  let ratingSum = 0
  let topGame: GamesSummary['topGame'] = null

  for (const game of games) {
    if (game.status in byStatus) {
      byStatus[game.status] += 1
    }

    ratingSum += game.rating
    platformCounts.set(
      game.platform_id,
      (platformCounts.get(game.platform_id) ?? 0) + 1
    )

    if (!topGame || game.rating > topGame.rating) {
      topGame = {
        id: game.id,
        title: game.title,
        rating: game.rating,
      }
    }
  }

  const totalGames = games.length
  const completionRate =
    totalGames > 0 ? Math.round((byStatus.completed / totalGames) * 100) : 0
  const averageRating =
    totalGames > 0 ? Math.round((ratingSum / totalGames) * 10) / 10 : null

  const byPlatform: PlatformStat[] = Array.from(platformCounts.entries())
    .map(([platformId, count]) => ({
      platformId,
      platformName: platformNames.get(platformId) ?? platformId,
      count,
    }))
    .sort((a, b) => b.count - a.count)

  return {
    totalGames,
    byStatus,
    completionRate,
    averageRating,
    totalNotes: matchingNotesCount,
    byPlatform,
    topGame,
  }
}