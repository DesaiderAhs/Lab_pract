import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'

export function createSupabaseClientForToken(token: string) {
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  })
}