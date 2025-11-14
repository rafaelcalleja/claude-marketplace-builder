/**
 * Select Command
 *
 * Interactive TUI for selecting plugin components.
 * Launches the Ink-based TUI from select-ink.tsx
 */

import { main } from '../select-ink';

/**
 * Select options
 */
export interface SelectOptions {
  /** Path to registry file */
  registryPath?: string;
  /** Path to output active-config file */
  outputPath?: string;
}

/**
 * Launch interactive component selector
 *
 * @param options - Select options
 */
export async function selectComponents(
  _options: SelectOptions
): Promise<void> {
  // Launch the TUI and wait for it to complete
  // Note: options (registryPath, outputPath) are currently hardcoded in select-ink.tsx
  // TODO: Pass options to main() in future refactor
  await main();
}
