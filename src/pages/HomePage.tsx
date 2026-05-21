import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'

export function HomePage() {
  const { auth } = useAuth()
  return (
    <div className="container">
      <div className="card" style={{ marginTop: 24 }}>
        <h1 className="h1">EnglishGame</h1>
      
        <div className="row">
          <Link className="btn" to="/topics">Vào Topics</Link>
          {!auth && <Link className="btn secondary" to="/login">Đăng nhập</Link>}
        </div>
      </div>
    </div>
  )
}
