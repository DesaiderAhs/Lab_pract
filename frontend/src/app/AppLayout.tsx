import { NavLink, Outlet } from 'react-router'

type AppLayoutProps = {
  userEmail: string | null
  onSignOut: () => Promise<void>
}

export function AppLayout({ userEmail, onSignOut }: AppLayoutProps) {
  return (
    <div className="app">
      <header className="app-header">
        <p className="app-title">Каталог игр</p>
        <nav aria-label="Основная навигация">
          {userEmail ? (
            <>
              <NavLink to="/games" end>Все игры</NavLink>
              <NavLink to="/games/new">Добавить игру</NavLink>
              <span className="user-badge">{userEmail}</span>
              <button
                type="button"
                className="button-reset"
                onClick={() => void onSignOut()}
              >
                Выйти
              </button>
            </>
          ) : (
            <NavLink to="/login">Вход / Регистрация</NavLink>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}