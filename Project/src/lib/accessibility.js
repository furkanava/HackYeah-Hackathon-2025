/**
 * WCAG 2.0 Accessibility Features
 * Ensures compliance with accessibility standards
 */

/**
 * Check color contrast ratio
 * @param {string} foreground - Foreground color (hex)
 * @param {string} background - Background color (hex)
 * @returns {number} Contrast ratio
 */
export const getContrastRatio = (foreground, background) => {
  const getLuminance = (color) => {
    const rgb = hexToRgb(color);
    const [r, g, b] = rgb.map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const l1 = getLuminance(foreground);
  const l2 = getLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Convert hex color to RGB
 */
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [0, 0, 0];
};

/**
 * Check if color combination meets WCAG standards
 * @param {string} foreground - Foreground color
 * @param {string} background - Background color
 * @param {string} level - WCAG level (AA or AAA)
 * @returns {boolean} Meets standards
 */
export const meetsWCAGStandards = (foreground, background, level = 'AA') => {
  const ratio = getContrastRatio(foreground, background);
  const standards = {
    AA: { normal: 4.5, large: 3 },
    AAA: { normal: 7, large: 4.5 }
  };
  
  return ratio >= standards[level].normal;
};

/**
 * Generate accessible color palette
 */
export const generateAccessiblePalette = (baseColor) => {
  const colors = {
    primary: baseColor,
    primaryHover: adjustBrightness(baseColor, -20),
    primaryActive: adjustBrightness(baseColor, -40),
    primaryText: getContrastColor(baseColor),
    secondary: adjustBrightness(baseColor, 30),
    accent: adjustBrightness(baseColor, 60),
    background: '#ffffff',
    surface: '#f8f9fa',
    text: '#212529',
    textSecondary: '#6c757d',
    border: '#dee2e6',
    error: '#dc3545',
    warning: '#ffc107',
    success: '#28a745',
    info: '#17a2b8'
  };
  
  return colors;
};

/**
 * Adjust color brightness
 */
const adjustBrightness = (hex, percent) => {
  const rgb = hexToRgb(hex);
  const adjusted = rgb.map(c => Math.max(0, Math.min(255, c + (c * percent / 100))));
  return `#${adjusted.map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
};

/**
 * Get contrasting text color
 */
const getContrastColor = (backgroundColor) => {
  const rgb = hexToRgb(backgroundColor);
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
};

/**
 * Accessibility utilities for React components
 */
export const accessibilityUtils = {
  /**
   * Generate ARIA labels
   */
  generateAriaLabel: (element, context) => {
    const labels = {
      button: `Przycisk ${context}`,
      input: `Pole ${context}`,
      select: `Lista wyboru ${context}`,
      slider: `Suwak ${context}`,
      chart: `Wykres ${context}`,
      table: `Tabela ${context}`
    };
    
    return labels[element] || context;
  },

  /**
   * Generate screen reader text
   */
  generateScreenReaderText: (text, context) => {
    return `<span class="sr-only">${text}</span>`;
  },

  /**
   * Generate focus management
   */
  manageFocus: (element, shouldFocus = true) => {
    if (shouldFocus && element) {
      element.focus();
    }
  },

  /**
   * Generate keyboard navigation
   */
  handleKeyboardNavigation: (event, onEnter, onEscape, onArrow) => {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        onEnter?.();
        break;
      case 'Escape':
        onEscape?.();
        break;
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        event.preventDefault();
        onArrow?.(event.key);
        break;
    }
  }
};

/**
 * High contrast mode support
 */
export const highContrastMode = {
  isEnabled: () => {
    return window.matchMedia('(prefers-contrast: high)').matches ||
           window.matchMedia('(prefers-contrast: more)').matches;
  },

  getStyles: () => ({
    backgroundColor: '#000000',
    color: '#ffffff',
    borderColor: '#ffffff',
    outlineColor: '#ffff00'
  }),

  applyToElement: (element) => {
    if (highContrastMode.isEnabled()) {
      Object.assign(element.style, highContrastMode.getStyles());
    }
  }
};

/**
 * Reduced motion support
 */
export const reducedMotion = {
  isEnabled: () => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  },

  getAnimationProps: (defaultProps) => {
    if (reducedMotion.isEnabled()) {
      return {
        ...defaultProps,
        transition: { duration: 0 },
        animate: { opacity: 1 }
      };
    }
    return defaultProps;
  }
};

/**
 * Screen reader announcements
 */
export const announceToScreenReader = (message, priority = 'polite') => {
  const announcement = document.createElement('div');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;
  
  document.body.appendChild(announcement);
  
  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
};
