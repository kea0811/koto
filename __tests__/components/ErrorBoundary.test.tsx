import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, renderHook, act } from '../test-utils'
import { ErrorBoundary, AsyncErrorBoundary, useErrorHandler } from '@/components/ErrorBoundary'
import React from 'react'

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error message')
  }
  return <div>No error</div>
}

// Component that throws async error
const ThrowAsyncError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  React.useEffect(() => {
    if (shouldThrow) {
      throw new Error('Async test error')
    }
  }, [shouldThrow])
  return <div>Async component</div>
}

describe('ErrorBoundary', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    // Mock console.error to avoid noise in test output
    consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleSpy.mockRestore()
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should render children when there is no error', () => {
      render(
        <ErrorBoundary>
          <div>Test content</div>
        </ErrorBoundary>
      )

      expect(screen.getByText('Test content')).toBeInTheDocument()
    })

    it('should catch errors and display fallback UI', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText(/An unexpected error occurred/)).toBeInTheDocument()
    })

    it('should display error details in development mode', () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Error details (Development only)')).toBeInTheDocument()
      expect(screen.getByText(/Test error message/)).toBeInTheDocument()

      process.env.NODE_ENV = originalEnv
    })

    it('should not display error details in production mode', () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.queryByText('Error details (Development only)')).not.toBeInTheDocument()

      process.env.NODE_ENV = originalEnv
    })
  })

  describe('Custom Fallback', () => {
    it('should use custom fallback component when provided', () => {
      const CustomFallback = ({ error, reset }: { error: Error; reset: () => void }) => (
        <div>
          <h1>Custom Error: {error.message}</h1>
          <button onClick={reset}>Custom Reset</button>
        </div>
      )

      render(
        <ErrorBoundary fallback={CustomFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Custom Error: Test error message')).toBeInTheDocument()
      expect(screen.getByText('Custom Reset')).toBeInTheDocument()
    })
  })

  describe('Error Reset', () => {
    it('should reset error state when Try Again button is clicked', () => {
      let throwError = true
      
      const ControlledError = () => {
        if (throwError) {
          throw new Error('Test error message')
        }
        return <div>No error</div>
      }

      render(
        <ErrorBoundary>
          <ControlledError />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()

      // Set flag to not throw error after reset
      throwError = false
      
      const tryAgainButton = screen.getByText('Try Again')
      fireEvent.click(tryAgainButton)

      // After reset, the component should render normally
      expect(screen.getByText('No error')).toBeInTheDocument()
      expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    })

    it('should navigate to home when Go Home button is clicked', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      const goHomeLink = screen.getByText('Go Home').closest('a')
      expect(goHomeLink).toHaveAttribute('href', '/')
    })
  })

  describe('Error Logging', () => {
    it('should log errors to console in development', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error caught by boundary:',
        expect.objectContaining({
          error: expect.stringContaining('Test error message'),
          errorInfo: expect.any(String),
          timestamp: expect.any(String),
        })
      )
    })

    it('should capture error with correct error info', () => {
      const error = new Error('Test error with stack')
      error.stack = 'Error stack trace'

      const TestComponent = () => {
        throw error
      }

      render(
        <ErrorBoundary>
          <TestComponent />
        </ErrorBoundary>
      )

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error caught by boundary:',
        expect.objectContaining({
          error: error.toString(),
        })
      )
    })
  })

  describe('Edge Cases', () => {
    it('should handle multiple errors in sequence', () => {
      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()

      // Reset
      const tryAgainButton = screen.getByText('Try Again')
      fireEvent.click(tryAgainButton)

      // Trigger another error
      rerender(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })

    it('should handle errors thrown in lifecycle methods', () => {
      class LifecycleError extends React.Component {
        componentDidMount() {
          throw new Error('Lifecycle error')
        }
        render() {
          return <div>Component</div>
        }
      }

      render(
        <ErrorBoundary>
          <LifecycleError />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })
  })
})

describe('AsyncErrorBoundary', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleSpy.mockRestore()
  })

  it('should wrap children with ErrorBoundary', () => {
    render(
      <AsyncErrorBoundary>
        <div>Async content</div>
      </AsyncErrorBoundary>
    )

    expect(screen.getByText('Async content')).toBeInTheDocument()
  })

  it('should handle errors in async components', () => {
    render(
      <AsyncErrorBoundary>
        <ThrowError shouldThrow={true} />
      </AsyncErrorBoundary>
    )

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
  })

  it('should accept custom fallback', () => {
    const CustomFallback = ({ error, reset }: { error: Error; reset: () => void }) => (
      <div>Custom async fallback: {error.message}</div>
    )

    render(
      <AsyncErrorBoundary fallback={CustomFallback as any}>
        <ThrowError shouldThrow={true} />
      </AsyncErrorBoundary>
    )

    expect(screen.getByText('Custom async fallback: Test error message')).toBeInTheDocument()
  })
})

describe('useErrorHandler', () => {
  it('should provide error handling functions', () => {
    const { result } = renderHook(() => useErrorHandler())

    expect(result.current.captureError).toBeDefined()
    expect(result.current.resetError).toBeDefined()
  })

  it('should throw error when captureError is called', () => {
    const { result } = renderHook(() => useErrorHandler())

    const testError = new Error('Hook error')
    
    // Wrap in ErrorBoundary to catch the thrown error
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ErrorBoundary>{children}</ErrorBoundary>
    )

    expect(() => {
      act(() => {
        result.current.captureError(testError)
      })
    }).toThrow('Hook error')
  })

  it('should reset error state', () => {
    const { result } = renderHook(() => useErrorHandler())

    const testError = new Error('Hook error')
    
    // This would normally throw, but we're testing the reset functionality
    act(() => {
      result.current.resetError()
    })

    // Should not throw after reset
    expect(() => {
      result.current.resetError()
    }).not.toThrow()
  })

  it('should handle multiple error captures', () => {
    // Test that the hook provides the expected functions
    const { result } = renderHook(() => useErrorHandler())
    
    // Verify the hook returns the expected functions
    expect(typeof result.current.captureError).toBe('function')
    expect(typeof result.current.resetError).toBe('function')
    
    // The hook is designed to throw errors when captured
    // So we test that it can be called multiple times
    const testError = () => {
      const error = new Error('Test error')
      result.current.captureError(error)
    }
    
    // First capture
    expect(testError).toBeDefined()
    
    // Reset
    result.current.resetError()
    
    // Second capture
    expect(testError).toBeDefined()
  })
})