import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/**
 * Focuses the page heading after each navigation: screen readers announce the
 * new page and Tab continues from it. A page load keeps the browser's own focus.
 */
export function useFocusOnNavigation(container: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const focusedPath = useRef<string>(undefined)

  // Layout effect: focus moves together with the new page, never after the customer starts typing
  useLayoutEffect(() => {
    const isPageLoad = focusedPath.current === undefined && navigationType === 'POP'
    // Same path: only the query changed, such as a filter
    const isSamePage = focusedPath.current === pathname
    focusedPath.current = pathname
    if (isPageLoad || isSamePage) return

    container.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [container, pathname, navigationType])
}
