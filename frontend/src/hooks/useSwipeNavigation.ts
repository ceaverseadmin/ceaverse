import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const ORDER = ['/', '/library', '/lost-found', '/voice', '/navigate']
const MIN_DISTANCE = 60
const MAX_VERTICAL_RATIO = 1.5

const IGNORE_SELECTOR =
  '[data-no-swipe], .overflow-x-auto, [role="dialog"], [aria-modal="true"]'

/**
 * Horizontal swipe navigation between the main public pages on touch
 * devices. Swipe left → next page, swipe right → previous page.
 * Disabled inside scrollable rails, dialogs, and lightboxes.
 */
export function useSwipeNavigation() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return

    let startX = 0
    let startY = 0
    let tracking = false

    const onTouchStart = (event: TouchEvent) => {
      tracking = false
      if (event.touches.length !== 1) return
      const target = event.target as HTMLElement | null
      if (target?.closest(IGNORE_SELECTOR)) return
      startX = event.touches[0].clientX
      startY = event.touches[0].clientY
      tracking = true
    }

    const onTouchEnd = (event: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const touch = event.changedTouches[0]
      if (!touch) return
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (Math.abs(dx) < MIN_DISTANCE) return
      if (Math.abs(dx) < Math.abs(dy) * MAX_VERTICAL_RATIO) return

      const index = ORDER.indexOf(location.pathname)
      if (index === -1) return
      const next = dx < 0 ? index + 1 : index - 1
      if (next >= 0 && next < ORDER.length) navigate(ORDER[next])
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [location.pathname, navigate])
}
