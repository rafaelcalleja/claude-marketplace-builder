/**
 * Terminal color support detection
 * T057: User Story 4 - Terminal Compatibility
 *
 * Detects terminal color capabilities and provides fallback colors
 * for terminals that don't support 256-color mode
 */

/**
 * Detect if terminal supports 256 colors
 * Checks COLORTERM, TERM environment variables
 */
export function supports256Color(): boolean {
  // COLORTERM=truecolor or COLORTERM=24bit indicates full color support
  if (process.env.COLORTERM === 'truecolor' || process.env.COLORTERM === '24bit') {
    return true;
  }

  // Check TERM variable for 256color support
  const term = process.env.TERM || '';
  if (term.includes('256color')) {
    return true;
  }

  // Check for common terminal emulators that support colors
  if (term.includes('xterm') || term.includes('screen') || term.includes('tmux')) {
    return true;
  }

  // Default to basic color support
  return false;
}

/**
 * Get appropriate color based on terminal capabilities
 * Falls back to basic ANSI colors if 256-color not supported
 */
export function getColor(
  color256: string,
  fallbackColor: 'white' | 'gray' | 'cyan' | 'green' | 'yellow' | 'red' | 'blue'
): string {
  return supports256Color() ? color256 : fallbackColor;
}

/**
 * Color palette with automatic degradation
 */
export const colors = {
  // Primary colors
  primary: getColor('cyan', 'cyan'),
  success: getColor('green', 'green'),
  warning: getColor('yellow', 'yellow'),
  error: getColor('red', 'red'),
  info: getColor('blue', 'blue'),

  // UI colors
  selected: getColor('green', 'green'),
  partial: getColor('yellow', 'yellow'),
  unselected: getColor('gray', 'gray'),
  cursor: getColor('white', 'white'),
  cursorBg: getColor('blue', 'blue'),

  // Status bar colors
  titleColor: getColor('cyan', 'cyan'),
  titleBg: getColor('blue', 'blue'),
  helpText: getColor('white', 'white'),

  // Tree colors
  sectionHeader: getColor('gray', 'gray'),
  border: getColor('cyan', 'cyan'),
};
