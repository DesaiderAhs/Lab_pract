import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY
const port = Number(process.env.PORT || 3001)
const rawOrigins = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Не настроены SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY')
}

if (!Number.isInteger(port) || port <= 0) {
  throw new Error('Переменная PORT должна быть положительным числом')
}

const frontendOrigins = rawOrigins
  .split(',')
  .map((item) => item.trim().replace(/\/$/, ''))
  .filter(Boolean)

if (frontendOrigins.length === 0) {
  throw new Error('Не настроена переменная FRONTEND_ORIGIN')
}

export const env = {
  port,
  frontendOrigins,
  supabaseUrl,
  supabasePublishableKey,
}