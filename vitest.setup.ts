import { beforeAll, afterAll, afterEach, vi } from 'vitest'

// Enable React 19 act() environment cleanly without suppressing console errors
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

beforeAll(() => {})

afterAll(() => {})

afterEach(() => {
  if (typeof document !== 'undefined') {
    document.body.innerHTML = ''
  }
  vi.clearAllMocks()
})

// Mock ResizeObserver for components that use it in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
