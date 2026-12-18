import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type * as ReactI18nextModule from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enUS from '@renderer/i18n/locales/en-us.json'

vi.unmock('@cherrystudio/ui')

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  request: vi.fn(),
  search: {} as Record<string, unknown>,
  showDoctor: vi.fn()
}))

vi.mock('@renderer/components/doctor', () => ({
  DoctorPopup: { show: (...args: unknown[]) => mocks.showDoctor(...args) }
}))

vi.mock('@renderer/ipc', () => ({
  ipcApi: { request: mocks.request }
}))

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/settings/about' }),
  useNavigate: () => mocks.navigate,
  useSearch: () => mocks.search
}))

vi.mock('@renderer/hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'light' })
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactI18nextModule>()),
  useTranslation: () => ({
    i18n: { language: 'zh-CN' },
    t: (key: string) => {
      return key === 'settings.about.repository.title' || key === 'settings.about.contact.title'
        ? enUS[key as keyof typeof enUS]
        : key === 'settings.doctor.entry.title'
          ? 'System diagnostics'
          : key
    }
  })
}))

// Forwards alt so empty-alt decorative logos stay hidden even without the wrapper.
vi.mock('@renderer/components/icons/LogoAvatar', () => ({
  default: ({ logo, alt }: { logo: string; alt?: string }) => <img src={logo} alt={alt} />
}))

import { AboutSettings } from '..'

const REPOSITORY_URL = 'https://github.com/guoruqiang/cherry-studio'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function renderAboutSettings() {
  render(<AboutSettings />)
  await waitFor(() => expect(mocks.request).toHaveBeenCalledWith('app.get_info'))
}

describe('AboutSettings diagnostics entry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.search = {}
    mocks.request.mockImplementation(async (route: string) => {
      if (route === 'app.get_info') return { isPortable: false, version: '2.0.0' }
      return undefined
    })
  })

  it('keeps diagnostics and developer actions out of the About search index', async () => {
    const { entries } = await import('../about.search')
    expect(entries.filter((entry) => ['diagnostics', 'debug-tools', 'sandbox'].includes(entry.anchorId))).toEqual([])
  })

  it('keeps diagnostics and developer actions out of the About page', async () => {
    await renderAboutSettings()

    expect(screen.queryByText('System diagnostics')).not.toBeInTheDocument()
    expect(screen.queryByText('settings.about.debug.title')).not.toBeInTheDocument()
    expect(screen.queryByText('settings.about.sandbox.title')).not.toBeInTheDocument()
  })

  it('opens an externally requested Doctor panel and consumes only that query', async () => {
    mocks.search = { doctor: 'report', focusId: 'support' }

    await renderAboutSettings()

    await waitFor(() => expect(mocks.showDoctor).toHaveBeenCalledWith({ initialPanel: 'report', settingsLayout: true }))
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: '/settings/about',
      search: expect.any(Function),
      replace: true
    })

    const updateSearch = mocks.navigate.mock.calls[0][0].search as (
      previous: Record<string, unknown>
    ) => Record<string, unknown>
    expect(updateSearch({ doctor: 'report', focusId: 'support' })).toEqual({ focusId: 'support' })
  })

  it('offers the NWAFUER release page instead of an in-app update, including on portable installs', async () => {
    const user = userEvent.setup()
    mocks.request.mockResolvedValueOnce({ isPortable: true, version: '2.2.8' })
    await renderAboutSettings()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'button.download' }))
    expect(mocks.request).toHaveBeenCalledWith('system.shell.open_external_website', `${REPOSITORY_URL}/releases`)
    expect(mocks.request).not.toHaveBeenCalledWith('app.updater.check_for_update')
  })

  it('retains the upstream documentation for the current locale', async () => {
    const user = userEvent.setup()
    await renderAboutSettings()
    await user.click(screen.getByRole('button', { name: 'docs.title' }))
    expect(mocks.request).toHaveBeenCalledWith('system.shell.open_external_website', 'https://cherryai.com.cn/docs')
  })

  it('links to the NWAFUER video tutorial', async () => {
    const user = userEvent.setup()
    await renderAboutSettings()
    await user.click(screen.getByRole('button', { name: 'settings.about.video_tutorial' }))
    expect(mocks.request).toHaveBeenCalledWith(
      'system.shell.open_external_website',
      expect.stringContaining('modal_id=7569992777850992826')
    )
  })

  it('names the app logo by its repository destination and hides decorative media', async () => {
    const user = userEvent.setup()
    await renderAboutSettings()

    const repositoryButton = screen.getByRole('button', { name: 'settings.about.repository' })
    expect(screen.queryByRole('button', { name: 'Cherry Studio' })).not.toBeInTheDocument()
    expect(within(repositoryButton).queryByRole('img')).not.toBeInTheDocument()

    await user.click(repositoryButton)
    expect(mocks.request).toHaveBeenCalledWith('system.shell.open_external_website', REPOSITORY_URL)
  })
})

describe('AboutSettings repository entry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.search = {}
    mocks.request.mockImplementation(async (route: string) => {
      if (route === 'app.get_info') return { isPortable: false, version: '2.0.0' }
      return undefined
    })
  })

  it('opens the project repository from the list entry', async () => {
    const user = userEvent.setup()
    await renderAboutSettings()

    expect(screen.getByText('Open-source project')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Open-source project' }))

    expect(mocks.request).toHaveBeenCalledWith('system.shell.open_external_website', REPOSITORY_URL)
  })
})
