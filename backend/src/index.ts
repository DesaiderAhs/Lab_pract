import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { env } from './config/env.js'
import { createSupabaseClientForToken } from './lib/supabase.js'
import { calculateGamesSummary } from './services/summary.js'
import type { GameStatus } from './services/summary.js'

const app = express()

app.use(
  cors({
    origin: env.frontendOrigin,
    methods: ['GET'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  })
)
app.use(express.json())

const allowedStatuses = new Set<GameStatus>(['planned', 'playing', 'completed'])

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return null
  }
  const token = header.slice('Bearer '.length).trim()
  return token.length > 0 ? token : null
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'game-catalog-api',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      res.status(401).json({
        error: 'Требуется авторизация. Передайте заголовок Authorization: Bearer <token>.',
      })
      return
    }

    const rawStatus = req.query.status
    let statusFilter: GameStatus | undefined

    if (rawStatus !== undefined) {
      if (typeof rawStatus !== 'string' || !allowedStatuses.has(rawStatus as GameStatus)) {
        res.status(400).json({
          error:
            'Недопустимый параметр status. Допустимые значения: planned, playing, completed.',
        })
        return
      }
      statusFilter = rawStatus as GameStatus
    }

    const supabase = createSupabaseClientForToken(token)
    const { data: userData, error: userError } = await supabase.auth.getUser(token)

    if (userError || !userData.user) {
      res.status(401).json({
        error: 'Недействительный или просроченный токен авторизации.',
      })
      return
    }

    const summary = await calculateGamesSummary(supabase, statusFilter)
    res.json(summary)
  } catch (err) {
    next(err)
  }
})

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Маршрут не найден.',
  })
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API error:', err)
  const message =
    err instanceof Error ? err.message : 'Внутренняя ошибка сервера.'
  res.status(500).json({ error: message })
})

app.listen(env.port, () => {
  console.log(`Backend запущен на http://localhost:${env.port}`)
})