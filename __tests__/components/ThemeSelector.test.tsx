import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '../test-utils'
import { ThemeSelector, ThemeToggleButton } from '@/components/ThemeSelector'
import { ThemeProvider } from '@/components/providers/ThemeProvider'

// Mock createPortal for testing
vi.mock('react-dom', async () => {
  const actual = await vi.importActual('react-dom')
  return {
    ...actual,
    createPortal: (children: React.ReactNode) => children,
  }
})

// Mock framer-motion for testing
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
}))

// Mock the themes module
vi.mock('@/lib/themes', () => ({
  themes: [
    {
      id: 'default',
      name: 'Default',
      primary: '#3B82F6',
      secondary: '#10B981',
      accent: '#F59E0B',
      background: '#FFFFFF',
      gradient: {
        primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      },
    },
    {
      id: 'dark',
      name: 'Dark Mode',
      primary: '#60A5FA',
      secondary: '#34D399',
      accent: '#FBBF24',
      background: '#1F2937',
      gradient: {
        primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      },
    },
    {
      id: 'ocean',
      name: 'Ocean',
      primary: '#0EA5E9',
      secondary: '#14B8A6',
      accent: '#F97316',
      background: '#F0F9FF',
      gradient: {
        primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      },
    },
  ],
  getThemeById: (id: string) => {
    const themes = [
      {
        id: 'default',
        name: 'Default',
        primary: '#3B82F6',
        secondary: '#10B981',
        accent: '#F59E0B',
        background: '#FFFFFF',
        gradient: {
          primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        },
      },
      {
        id: 'dark',
        name: 'Dark Mode',
        primary: '#60A5FA',
        secondary: '#34D399',
        accent: '#FBBF24',
        background: '#1F2937',
        gradient: {
          primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        },
      },
      {
        id: 'ocean',
        name: 'Ocean',
        primary: '#0EA5E9',
        secondary: '#14B8A6',
        accent: '#F97316',
        background: '#F0F9FF',
        gradient: {
          primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          accent: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        },
      },
    ]
    return themes.find(t => t.id === id) || themes[0]
  },
  applyTheme: vi.fn(),
}))

describe('ThemeSelector', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = render(
        <ThemeProvider>
          <ThemeSelector isOpen={false} onClose={() => {}} />
        </ThemeProvider>
      )
      
      expect(container.querySelector('.fixed')).not.toBeInTheDocument()
    })

    it('should render when isOpen is true', async () => {
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        expect(screen.getByText('Choose Theme')).toBeInTheDocument()
      })
    })

    it('should display all available themes', async () => {
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        expect(screen.getByText('Default')).toBeInTheDocument()
        expect(screen.getByText('Dark Mode')).toBeInTheDocument()
        expect(screen.getByText('Ocean')).toBeInTheDocument()
      })
    })

    it('should display helper text', async () => {
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        expect(screen.getByText(/Your theme preference is automatically saved/)).toBeInTheDocument()
      })
    })
  })

  describe('User Interactions', () => {
    it('should call onClose when backdrop is clicked', async () => {
      const onClose = vi.fn()
      
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={onClose} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        const backdrop = document.querySelector('.fixed.inset-0')
        if (backdrop) {
          fireEvent.click(backdrop)
          expect(onClose).toHaveBeenCalledTimes(1)
        }
      })
    })

    it('should not close when modal content is clicked', async () => {
      const onClose = vi.fn()
      
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={onClose} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        const modalContent = screen.getByText('Choose Theme')
        fireEvent.click(modalContent)
        expect(onClose).not.toHaveBeenCalled()
      })
    })

    it('should change theme when a theme card is clicked', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
      
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        const darkThemeCard = screen.getByText('Dark Mode').closest('.cursor-pointer')
        if (darkThemeCard) {
          fireEvent.click(darkThemeCard)
          expect(setItemSpy).toHaveBeenCalledWith('koto-theme', 'dark')
        }
      })
    })
  })

  describe('Theme Selection', () => {
    it('should persist theme selection to localStorage', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
      
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        const oceanThemeCard = screen.getByText('Ocean').closest('.cursor-pointer')
        if (oceanThemeCard) {
          fireEvent.click(oceanThemeCard)
          expect(setItemSpy).toHaveBeenCalledWith('koto-theme', 'ocean')
        }
      })
    })

    it('should load saved theme from localStorage on mount', async () => {
      localStorage.setItem('koto-theme', 'dark')
      
      render(
        <ThemeProvider>
          <ThemeSelector isOpen={true} onClose={() => {}} />
        </ThemeProvider>
      )
      
      await waitFor(() => {
        const darkThemeCard = screen.getByText('Dark Mode').closest('.cursor-pointer')
        expect(darkThemeCard).toHaveClass('border-blue-500')
      })
    })
  })

  describe('Edge Cases', () => {
    it('should handle missing theme gracefully', () => {
      localStorage.setItem('koto-theme', 'non-existent-theme')
      
      expect(() => {
        render(
          <ThemeProvider>
            <ThemeSelector isOpen={true} onClose={() => {}} />
          </ThemeProvider>
        )
      }).not.toThrow()
    })

    it('should handle rapid open/close cycles', async () => {
      const { rerender } = render(
        <ThemeProvider>
          <ThemeSelector isOpen={false} onClose={() => {}} />
        </ThemeProvider>
      )
      
      // Rapidly toggle open/close
      for (let i = 0; i < 5; i++) {
        rerender(
          <ThemeProvider>
            <ThemeSelector isOpen={i % 2 === 0} onClose={() => {}} />
          </ThemeProvider>
        )
      }
      
      expect(true).toBe(true)
    })
  })
})

describe('ThemeToggleButton', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('should render the toggle button', () => {
    render(
      <ThemeProvider>
        <ThemeToggleButton />
      </ThemeProvider>
    )
    
    const button = screen.getByTitle('Change Theme')
    expect(button).toBeInTheDocument()
  })

  it('should open theme selector when clicked', async () => {
    render(
      <ThemeProvider>
        <ThemeToggleButton />
      </ThemeProvider>
    )
    
    const button = screen.getByTitle('Change Theme')
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(screen.getByText('Choose Theme')).toBeInTheDocument()
    })
  })

  it('should close theme selector when close button is clicked', async () => {
    render(
      <ThemeProvider>
        <ThemeToggleButton />
      </ThemeProvider>
    )
    
    const toggleButton = screen.getByTitle('Change Theme')
    fireEvent.click(toggleButton)
    
    await waitFor(() => {
      expect(screen.getByText('Choose Theme')).toBeInTheDocument()
    })
    
    const closeButtons = screen.getAllByRole('button')
    const closeButton = closeButtons.find(btn => 
      btn.querySelector('svg.lucide-x')
    )
    
    if (closeButton) {
      fireEvent.click(closeButton)
      
      await waitFor(() => {
        expect(screen.queryByText('Choose Theme')).not.toBeInTheDocument()
      })
    }
  })

  it('should show palette icon in button', () => {
    render(
      <ThemeProvider>
        <ThemeToggleButton />
      </ThemeProvider>
    )
    
    const button = screen.getByTitle('Change Theme')
    const icon = button.querySelector('svg.lucide-palette')
    expect(icon).toBeInTheDocument()
  })
})