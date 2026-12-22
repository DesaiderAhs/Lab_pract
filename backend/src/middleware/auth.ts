import type { NextFunction, Request, Response } from 'express'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseClientForToken } from '../lib/supabase.js'

export type AuthContext = {
  userId: string
  userEmail: string | null
  supabase: SupabaseClient
}

export type AuthenticatedRequest = Request & {
  auth?: AuthContext
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return null
  }
  const token = header.slice('Bearer '.length).trim()
  return token.length > 0 ? token : null
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      res.status(401).json({
        error: 'Требуется авторизация. Передайте заголовок Authorization: Bearer <token>.',
      })
      return
    }

    const supabase = createSupabaseClientForToken(token)
    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      res.status(401).json({
        error: 'Недействительный или просроченный токен авторизации.',
      })
      return
    }

    req.auth = {
      userId: data.user.id,
      userEmail: data.user.email ?? null,
      supabase,
    }

    next()
  } catch (err) {
    next(err)
  }
}