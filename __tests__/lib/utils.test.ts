import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn utility function', () => {
  describe('Basic functionality', () => {
    it('should merge class names', () => {
      const result = cn('class1', 'class2')
      expect(result).toBe('class1 class2')
    })

    it('should handle single class', () => {
      const result = cn('single-class')
      expect(result).toBe('single-class')
    })

    it('should handle empty input', () => {
      const result = cn()
      expect(result).toBe('')
    })

    it('should handle null and undefined', () => {
      const result = cn(null, undefined, 'valid-class')
      expect(result).toBe('valid-class')
    })

    it('should handle boolean values', () => {
      const result = cn(true && 'show', false && 'hide', 'always')
      expect(result).toBe('show always')
    })
  })

  describe('Tailwind class merging', () => {
    it('should merge conflicting padding classes', () => {
      const result = cn('p-4', 'p-8')
      expect(result).toBe('p-8')
    })

    it('should merge conflicting margin classes', () => {
      const result = cn('m-2', 'm-4', 'mt-8')
      expect(result).toBe('m-4 mt-8')
    })

    it('should merge conflicting color classes', () => {
      const result = cn('text-red-500', 'text-blue-500')
      expect(result).toBe('text-blue-500')
    })

    it('should merge conflicting background classes', () => {
      const result = cn('bg-white', 'bg-black')
      expect(result).toBe('bg-black')
    })

    it('should keep non-conflicting classes', () => {
      const result = cn('p-4', 'text-red-500', 'm-2', 'flex')
      expect(result).toBe('p-4 text-red-500 m-2 flex')
    })

    it('should handle hover states correctly', () => {
      const result = cn('hover:bg-red-500', 'hover:bg-blue-500')
      expect(result).toBe('hover:bg-blue-500')
    })

    it('should handle responsive prefixes', () => {
      const result = cn('md:p-4', 'md:p-8', 'lg:p-12')
      expect(result).toBe('md:p-8 lg:p-12')
    })
  })

  describe('Complex scenarios', () => {
    it('should handle arrays of classes', () => {
      const result = cn(['class1', 'class2'], 'class3')
      expect(result).toBe('class1 class2 class3')
    })

    it('should handle conditional classes with objects', () => {
      const result = cn(
        'base-class',
        {
          'active': true,
          'disabled': false,
        }
      )
      expect(result).toBe('base-class active')
    })

    it('should handle nested arrays', () => {
      const result = cn('base', ['nested1', ['nested2', 'nested3']])
      expect(result).toBe('base nested1 nested2 nested3')
    })

    it('should handle mixed input types', () => {
      const result = cn(
        'string-class',
        ['array-class'],
        { 'object-class': true },
        null,
        undefined,
        false && 'false-class',
        true && 'true-class'
      )
      expect(result).toBe('string-class array-class object-class true-class')
    })

    it('should handle template literals', () => {
      const size = 'lg'
      const color = 'blue'
      const result = cn(`text-${size}`, `bg-${color}-500`)
      expect(result).toBe('text-lg bg-blue-500')
    })
  })

  describe('Edge cases', () => {
    it('should handle very long class strings', () => {
      const longClass = Array(100).fill('class').join(' ')
      const result = cn(longClass, 'additional')
      expect(result).toContain('additional')
    })

    it('should handle special characters in class names', () => {
      const result = cn('class-with-dash', 'class_with_underscore', 'class.with.dot')
      expect(result).toBe('class-with-dash class_with_underscore class.with.dot')
    })

    it('should handle whitespace correctly', () => {
      const result = cn('  class1  ', '  class2  ', '  class3  ')
      expect(result).toBe('class1 class2 class3')
    })

    it('should handle duplicate classes', () => {
      const result = cn('duplicate', 'duplicate', 'unique')
      // clsx doesn't remove duplicates when passed as separate arguments
      // it only removes them when in the same string
      expect(result).toBe('duplicate duplicate unique')
    })

    it('should handle empty strings', () => {
      const result = cn('', 'valid', '', 'class')
      expect(result).toBe('valid class')
    })

    it('should handle classes with numbers', () => {
      const result = cn('class1', 'class2', 'class3')
      expect(result).toBe('class1 class2 class3')
    })
  })

  describe('Real-world use cases', () => {
    it('should handle component variant classes', () => {
      const baseClasses = 'px-4 py-2 rounded-md font-medium'
      const variantClasses = {
        primary: 'bg-blue-500 text-white hover:bg-blue-600',
        secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300',
      }
      const variant = 'primary' as keyof typeof variantClasses
      const disabled = false
      
      const result = cn(
        baseClasses,
        variantClasses[variant],
        disabled && 'opacity-50 cursor-not-allowed'
      )
      
      expect(result).toBe('px-4 py-2 rounded-md font-medium bg-blue-500 text-white hover:bg-blue-600')
    })

    it('should handle responsive layout classes', () => {
      const result = cn(
        'grid',
        'grid-cols-1',
        'sm:grid-cols-2',
        'md:grid-cols-3',
        'lg:grid-cols-4',
        'gap-4',
        'p-4'
      )
      
      expect(result).toBe('grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4')
    })

    it('should handle state-based styling', () => {
      const isActive = true
      const isDisabled = false
      const hasError = false
      
      const result = cn(
        'base-input',
        'border',
        'rounded',
        isActive && 'ring-2 ring-blue-500',
        isDisabled && 'bg-gray-100 cursor-not-allowed',
        hasError && 'border-red-500 text-red-500'
      )
      
      expect(result).toBe('base-input border rounded ring-2 ring-blue-500')
    })

    it('should handle animation classes', () => {
      const result = cn(
        'transition-all',
        'duration-300',
        'ease-in-out',
        'hover:scale-105',
        'active:scale-95'
      )
      
      expect(result).toBe('transition-all duration-300 ease-in-out hover:scale-105 active:scale-95')
    })

    it('should override utility classes correctly', () => {
      const defaultClasses = 'p-4 m-2 text-sm bg-gray-100'
      const overrideClasses = 'p-6 text-lg bg-white'
      
      const result = cn(defaultClasses, overrideClasses)
      
      expect(result).toBe('m-2 p-6 text-lg bg-white')
    })
  })
})