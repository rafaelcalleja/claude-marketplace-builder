#!/usr/bin/env tsx
/**
 * Manual verification test for TUI lifecycle fix
 *
 * This test verifies that the blessed TUI:
 * 1. Properly returns a Promise
 * 2. Keeps the process alive (doesn't exit immediately)
 * 3. Resolves the Promise when quit
 *
 * Expected behavior:
 * - TUI should appear and remain interactive
 * - After 2 seconds, it should automatically quit
 * - Process should exit cleanly with code 0
 */

import { main } from '../../src/select-blessed-v3';

async function verifyTUILifecycle() {
  console.log('Starting TUI lifecycle test...');
  console.log('TUI should appear and remain active for 2 seconds');

  const startTime = Date.now();

  // Simulate automatic quit after 2 seconds
  setTimeout(() => {
    // Send Ctrl+C to trigger quit
    process.emit('SIGINT' as any);
  }, 2000);

  // This should block for 2 seconds until quit
  await main();

  const duration = Date.now() - startTime;

  console.log(`\nTUI lifecycle test completed!`);
  console.log(`Duration: ${duration}ms (expected ~2000ms)`);

  if (duration < 1900) {
    console.error('ERROR: TUI exited too quickly! Promise not working.');
    process.exit(1);
  }

  console.log('SUCCESS: TUI lifecycle working correctly');
  process.exit(0);
}

verifyTUILifecycle().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});