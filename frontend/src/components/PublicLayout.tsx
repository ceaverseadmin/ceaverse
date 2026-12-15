import { Outlet } from 'react-router-dom'
import { useSwipeNavigation } from '../hooks/useSwipeNavigation'
import Footer from './Footer'
import Navbar from './Navbar'

export default function PublicLayout() {
  useSwipeNavigation()

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
