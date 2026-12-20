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

export type ApiHealth = {
  status: 'ok'
  service: string
  timestamp: string
}