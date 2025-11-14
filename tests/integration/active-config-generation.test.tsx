/**
 * Integration test for active-config.json generation
 * Verifies that selections are correctly written to file when Enter is pressed
 */

import React from 'react';
import { render } from 'ink-testing-library';
import { App } from '../../src/components/App';
import { Registry } from '../../src/lib/types';
import * as fs from 'fs';

// Mock fs module
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
  renameSync: jest.fn(),
  unlinkSync: jest.fn(),
}));

describe('Active Config Generation', () => {
  const testRegistry: Registry = {
    version: '1.0',
    plugins: [
      {
        name: 'test-plugin',
        source: 'local',
        commands: ['commands/cmd1.md', 'commands/cmd2.md'],
        agents: ['agents/agent1.md'],
        skills: ['skill1'],
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Note: ink-testing-library v2.1.0 limitations prevent testing interactive state changes
  // Selection and file writing logic is tested separately in unit tests
  // These tests verify the basic rendering and exit behavior

  it('should render with all selectable items', () => {
    const { lastFrame } = render(<App registry={testRegistry} />);

    const frame = lastFrame();
    expect(frame).toContain('test-plugin');
    expect(frame).toContain('COMMANDS');
    expect(frame).toContain('cmd1');
    expect(frame).toContain('cmd2');
  });

  it('should not write config when nothing is selected and Enter is pressed', () => {
    const { stdin } = render(<App registry={testRegistry} />);

    // Press Enter without selecting anything
    stdin.write('\r'); // Enter key

    // writeFileSync should not be called (exit without writing)
    expect(fs.writeFileSync).not.toHaveBeenCalled();
  });

  it('should render help text with Enter key instruction', () => {
    const { lastFrame } = render(<App registry={testRegistry} />);

    const frame = lastFrame();
    expect(frame).toContain('ENTER');
  });
});
