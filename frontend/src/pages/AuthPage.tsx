import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setInfo('')

    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Введите корректный email.')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.')
      return
    }

    setSubmitting(true)

    try {
      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        })

        if (signUpError) {
          throw signUpError
        }

        if (!data.session) {
          setInfo('Аккаунт создан. Подтвердите email по ссылке из письма, затем войдите.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })

        if (signInError) {
          throw signInError
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message.includes('Invalid login credentials')) {
          setError('Неверный email или пароль.')
        } else if (err.message.includes('User already registered')) {
          setError('Пользователь с таким email уже зарегистрирован.')
        } else {
          setError(err.message)
        }
      } else {
        setError('Ошибка авторизации.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-container">
      <h1>{mode === 'login' ? 'Вход в аккаунт' : 'Регистрация'}</h1>
      <p className="auth-subtitle">
        Войдите, чтобы управлять своей личной коллекцией игр в базе данных.
      </p>

      <div className="auth-tabs">
        <button
          type="button"
          className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => {
            setMode('login')
            setError('')
            setInfo('')
          }}
        >
          Вход
        </button>
        <button
          type="button"
          className={mode === 'register' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => {
            setMode('register')
            setError('')
            setInfo('')
          }}
        >
          Регистрация
        </button>
      </div>

      <form className="game-form" onSubmit={handleSubmit} noValidate>
        {error && <p className="form-error" role="alert">{error}</p>}
        {info && <p className="status-message" role="status">{info}</p>}

        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          required
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="auth-password">Пароль (от 6 символов)</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          required
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="form-buttons">
          <button type="submit" className="button-link" disabled={submitting}>
            {submitting
              ? 'Подождите...'
              : mode === 'login'
              ? 'Войти'
              : 'Зарегистрироваться'}
          </button>
        </div>
      </form>
    </section>
  )
}