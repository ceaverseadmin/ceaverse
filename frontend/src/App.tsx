import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import PwaUpdatePrompt from './components/PwaUpdatePrompt'
import PwaInstallPrompt from './components/PwaInstallPrompt'
import { ToastProvider } from './components/Toast'
import { router } from './router'

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <RouterProvider router={router} />
        <PwaUpdatePrompt />
        <PwaInstallPrompt />
      </ToastProvider>
    </ErrorBoundary>
  )
}
