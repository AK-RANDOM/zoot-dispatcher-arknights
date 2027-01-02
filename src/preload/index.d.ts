import type { DesktopApi } from '../shared/platform/desktop'

export {}

declare global {
  interface Window {
    desktop: DesktopApi
  }
}
