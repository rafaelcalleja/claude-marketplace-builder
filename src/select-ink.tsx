#!/usr/bin/env node
/**
 * Ink-based interactive plugin selector
 * Main entry point for TUI using Ink framework
 */

import React from 'react';
import { render } from 'ink';
import { App } from './components/App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Registry } from './lib/types';
import { readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * T056: Signal handlers for graceful shutdown
 * Ensures terminal cleanup on SIGTERM, SIGINT, and uncaught exceptions
 * Ink will handle terminal state restoration automatically when process.exit() is called
 */

// Handle SIGTERM (kill command, systemd stop, etc.)
process.on('SIGTERM', () => {
  console.log('\nReceived SIGTERM, shutting down gracefully...');
  process.exit(0); // Triggers Ink's cleanup
});

// Handle SIGINT (Ctrl+C)
// Note: Ink handles this by default, but we add explicit handler for clarity
process.on('SIGINT', () => {
  console.log('\nReceived SIGINT, shutting down gracefully...');
  process.exit(0); // Triggers Ink's cleanup
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('\nUncaught exception:', error.message);
  console.error(error.stack);
  process.exit(1); // Still triggers Ink's cleanup
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: unknown) => {
  console.error('\nUnhandled promise rejection:', reason);
  process.exit(1); // Still triggers Ink's cleanup
});

/**
 * Load registry synchronously
 * Ported from select-blessed-v3.ts
 */
function loadRegistry(): Registry {
  const registryPath = resolve(process.cwd(), 'registry.json');
  try {
    const content = readFileSync(registryPath, 'utf-8');
    return JSON.parse(content);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error(
        'Registry file not found. Run curator add-plugin first.'
      );
    }
    if (error instanceof SyntaxError) {
      throw new Error(`Malformed registry.json: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Main function - launches the Ink TUI
 * T055: Wraps App in ErrorBoundary to catch crashes and ensure terminal cleanup
 */
export async function main(): Promise<void> {
  try {
    const registry = loadRegistry();

    // Validate registry has plugins
    if (!registry.plugins || registry.plugins.length === 0) {
      console.log('No plugins found in registry. Run curator add-plugin first.');
      process.exit(0);
    }

    // Render the Ink app wrapped in ErrorBoundary
    // ErrorBoundary will catch component crashes and display error gracefully
    // Ink will still handle terminal cleanup automatically
    const { waitUntilExit } = render(
      <ErrorBoundary>
        <App registry={registry} />
      </ErrorBoundary>
    );

    // Wait for the user to exit the TUI before continuing
    await waitUntilExit();
  } catch (error: any) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Only run if executed directly (not imported)
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
