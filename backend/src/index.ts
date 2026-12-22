import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { env } from './config/env.js'
import { requireAuth } from './middleware/auth.js'
import type { AuthenticatedRequest } from './middleware/auth.js'
import { createGame, HttpError, validateGameInput } from './services/games.js'
import { calculateGamesSummary } from './services/summary.js'
import type { GameStatus } from './services/summary.js'

const app = express()

app.use(
  cors({
    origin: env.frontendOrigins,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  })
)
app.use(express.json())

const allowedStatuses = new Set<GameStatus>(['planned', 'playing', 'completed'])

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'game-catalog-api',
    timestamp: new Date().toISOString(),
  })
})

app.get(
  '/api/summary',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.auth) {
        res.status(401).json({ error: 'Требуется авторизация.' })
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

      const summary = await calculateGamesSummary(req.auth.supabase, statusFilter)
      res.json(summary)
    } catch (err) {
      next(err)
    }
  }
)

app.post(
  '/api/games',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.auth) {
        res.status(401).json({ error: 'Требуется авторизация.' })
        return
      }

      const input = validateGameInput(req.body)
      const created = await createGame(req.auth.supabase, req.auth.userId, input)
      res.status(201).json(created)
    } catch (err) {
      next(err)
    }
  }
)

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Маршрут не найден.',
  })
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: unknown }).status === 400
  ) {
    res.status(400).json({ error: 'Некорректный JSON в теле запроса.' })
    return
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message })
    return
  }

  console.error('API error:', err)
  const message =
    err instanceof Error ? err.message : 'Внутренняя ошибка сервера.'
  res.status(500).json({ error: message })
})

app.listen(env.port, () => {
  console.log(`Backend запущен на http://localhost:${env.port}`)
})