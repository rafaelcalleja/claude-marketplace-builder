/**
 * Select Command
 *
 * Interactive TUI for selecting plugin components.
 * Launches the blessed-based TUI from select-blessed-v3.ts
 */

import { main } from '../select-blessed-v3';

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
  // Note: options (registryPath, outputPath) are currently hardcoded in select-blessed-v3
  // TODO: Pass options to main() in future refactor
  await main();
}
