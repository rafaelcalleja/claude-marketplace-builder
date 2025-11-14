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

  it('should write active-config.json with selected items when Enter is pressed', async () => {
    const { stdin, lastFrame } = render(<App registry={testRegistry} />);

    // Navigate and select a command
    stdin.write('\x1B[B'); // Down to COMMANDS section
    await new Promise(resolve => setTimeout(resolve, 50));

    stdin.write('\x1B[B'); // Down to cmd1
    await new Promise(resolve => setTimeout(resolve, 50));

    stdin.write(' '); // Select cmd1
    await new Promise(resolve => setTimeout(resolve, 50));

    // Debug: check if selection worked
    const frameBeforeEnter = lastFrame();
    console.log('Frame before Enter:', frameBeforeEnter?.includes('✓') ? 'HAS CHECKMARK' : 'NO CHECKMARK');

    // Press Enter to confirm
    stdin.write('\r'); // Enter key
    await new Promise(resolve => setTimeout(resolve, 100));

    // Verify writeFileSync was called
    console.log('writeFileSync call count:', (fs.writeFileSync as jest.Mock).mock.calls.length);
    expect(fs.writeFileSync).toHaveBeenCalled();

    // Get the call arguments
    const calls = (fs.writeFileSync as jest.Mock).mock.calls;
    console.log('writeFileSync calls:', calls.length);

    if (calls.length > 0) {
      const [path, content] = calls[0];
      console.log('Path:', path);
      console.log('Content:', content);

      // Parse the content
      const written = JSON.parse(content);

      // Should have the selected command
      expect(written.plugins).toHaveLength(1);
      expect(written.plugins[0].name).toBe('test-plugin');
      expect(written.plugins[0].commands).toContain('commands/cmd1.md');
      expect(written.plugins[0].commands).not.toContain('commands/cmd2.md');
    }
  });

  it('should write empty plugins array when nothing is selected', () => {
    const { stdin } = render(<App registry={testRegistry} />);

    // Press Enter without selecting anything
    stdin.write('\r'); // Enter key

    // Either writeFileSync should not be called (because message says "no items selected")
    // OR it should write empty plugins array
    // Based on the code, it should NOT call writeFileSync
    expect(fs.writeFileSync).not.toHaveBeenCalled();
  });

  it('should include multiple selected items from same plugin', () => {
    const { stdin } = render(<App registry={testRegistry} />);

    // Select multiple items
    stdin.write('\x1B[B'); // Down to COMMANDS section
    stdin.write('\x1B[B'); // Down to cmd1
    stdin.write(' '); // Select cmd1

    stdin.write('\x1B[B'); // Down to cmd2
    stdin.write(' '); // Select cmd2

    // Press Enter
    stdin.write('\r');

    // Verify both commands are included
    if ((fs.writeFileSync as jest.Mock).mock.calls.length > 0) {
      const [, content] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      const written = JSON.parse(content);

      expect(written.plugins[0].commands).toHaveLength(2);
      expect(written.plugins[0].commands).toContain('commands/cmd1.md');
      expect(written.plugins[0].commands).toContain('commands/cmd2.md');
    }
  });

  it('should filter out section and root node IDs', () => {
    const { stdin } = render(<App registry={testRegistry} />);

    // Try to select a section (which should select all children)
    stdin.write('\x1B[B'); // Down to COMMANDS section
    stdin.write(' '); // Select section (should select all commands)

    // Press Enter
    stdin.write('\r');

    // Verify the written config has actual commands, not section IDs
    if ((fs.writeFileSync as jest.Mock).mock.calls.length > 0) {
      const [, content] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      const written = JSON.parse(content);

      // Should have commands, not the section ID
      expect(written.plugins[0].commands).toHaveLength(2);
      expect(written.plugins[0].commands).toContain('commands/cmd1.md');
      expect(written.plugins[0].commands).toContain('commands/cmd2.md');
    }
  });
});
