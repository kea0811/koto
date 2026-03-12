import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LanguageManager from '@/components/LanguageManager';

// Mock fetch
global.fetch = jest.fn();

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

describe('LanguageManager', () => {
  const mockOnClose = jest.fn();
  const mockOnSave = jest.fn();
  
  const mockLanguages = [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      flag: '🇬🇧',
      direction: 'ltr' as const,
      enabled: true,
    },
    {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      flag: '🇪🇸',
      direction: 'ltr' as const,
      enabled: false,
    },
    {
      code: 'ar',
      name: 'Arabic',
      nativeName: 'العربية',
      flag: '🇸🇦',
      direction: 'rtl' as const,
      enabled: false,
    },
  ];
  
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      json: async () => ({ success: true, data: mockLanguages }),
    });
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });
  
  it('should not render when isOpen is false', () => {
    const { container } = render(
      <LanguageManager
        isOpen={false}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    expect(container.firstChild).toBeNull();
  });
  
  it('should fetch and display languages when opened', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    // Check that fetch was called
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/languages');
    });
    
    // Check that languages are displayed
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
      expect(screen.getByText('Spanish')).toBeInTheDocument();
      expect(screen.getByText('Arabic')).toBeInTheDocument();
    });
  });
  
  it('should filter languages based on search query', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    // Search for Spanish
    const searchInput = screen.getByPlaceholderText('Search languages...');
    fireEvent.change(searchInput, { target: { value: 'span' } });
    
    // Spanish should be visible, others should be filtered out
    expect(screen.getByText('Spanish')).toBeInTheDocument();
    expect(screen.queryByText('English')).not.toBeInTheDocument();
    expect(screen.queryByText('Arabic')).not.toBeInTheDocument();
  });
  
  it('should toggle language selection', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
        selectedLanguages={['en']}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    // Click on Spanish to select it
    const spanishButton = screen.getByText('Spanish').closest('button');
    fireEvent.click(spanishButton!);
    
    // Click on English to deselect it
    const englishButton = screen.getByText('English').closest('button');
    fireEvent.click(englishButton!);
    
    // Check selection count
    expect(screen.getByText('1 language selected')).toBeInTheDocument();
  });
  
  it('should call onSave with selected languages', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
        selectedLanguages={['en']}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    // Select Spanish
    const spanishButton = screen.getByText('Spanish').closest('button');
    fireEvent.click(spanishButton!);
    
    // Mock successful PATCH request
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({ success: true }),
    });
    
    // Click save
    const saveButton = screen.getByText('Save Selection');
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(['en', 'es']);
      expect(mockOnClose).toHaveBeenCalled();
    });
  });
  
  it('should close when cancel is clicked', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    // Click cancel
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(mockOnClose).toHaveBeenCalled();
  });
  
  it('should close when clicking outside the modal', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    // Click the backdrop
    const backdrop = screen.getByText('Manage Languages').closest('div')?.parentElement;
    if (backdrop) {
      fireEvent.click(backdrop);
    }
    
    expect(mockOnClose).toHaveBeenCalled();
  });
  
  it('should display RTL indicator for RTL languages', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Arabic')).toBeInTheDocument();
    });
    
    // Check for RTL indicator
    expect(screen.getByText('RTL')).toBeInTheDocument();
  });
  
  it('should handle API errors gracefully', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    
    // Mock API error
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'));
    
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );
    
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error fetching languages:',
        expect.any(Error)
      );
    });
    
    consoleErrorSpy.mockRestore();
  });
  
  it('should disable save button when no languages are selected', async () => {
    render(
      <LanguageManager
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
        selectedLanguages={[]}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('English')).toBeInTheDocument();
    });
    
    const saveButton = screen.getByText('Save Selection').closest('button');
    expect(saveButton).toBeDisabled();
  });
});