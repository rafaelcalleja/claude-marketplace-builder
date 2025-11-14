/**
 * Unit tests for App component
 * Tests integration, registry loading, and basic behavior
 */

import { render } from 'ink-testing-library';
import React from 'react';
import { App } from '../../../src/components/App';
import { Registry } from '../../../src/lib/types';

describe('App Component', () => {
  const mockRegistry: Registry = {
    version: '1.0.0',
    plugins: [
      {
        name: 'test-plugin',
        source: '/path/to/plugin',
        commands: ['commands/test.md', 'commands/help.md'],
        agents: ['agents/helper.md'],
        skills: ['skill-one', 'skill-two'],
        hooks: [
          {
            id: 'test-plugin:PreToolUse:0',
            event: 'PreToolUse',
            config: {
              type: 'command',
              matcher: 'Edit',
              command: 'python hooks/check.py',
            },
          },
        ],
        mcps: [
          {
            id: 'test-plugin:mcp:fs',
            name: 'filesystem',
            config: {
              command: 'npx mcp-server-fs',
            },
          },
        ],
      },
    ],
  };

  const mockMultiPluginRegistry: Registry = {
    version: '1.0.0',
    plugins: [
      {
        name: 'plugin-alpha',
        source: '/path/to/alpha',
        commands: ['commands/alpha.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      },
      {
        name: 'plugin-beta',
        source: '/path/to/beta',
        commands: ['commands/beta.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      },
      {
        name: 'plugin-gamma',
        source: '/path/to/gamma',
        commands: ['commands/gamma.md'],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      },
    ],
  };

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      expect(lastFrame()).toBeDefined();
    });

    it('should display title', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('PLUGIN CURATOR');
    });

    it('should render help text', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('Navigate');
      expect(output).toContain('Select');
      expect(output).toContain('Confirm');
    });

    it('should handle empty registry', () => {
      const emptyRegistry: Registry = {
        version: '1.0.0',
        plugins: [],
      };

      const { lastFrame } = render(<App registry={emptyRegistry} />);
      const output = lastFrame();
      expect(output).toBeDefined();
      expect(output).toContain('PLUGIN CURATOR');
      expect(output).toContain('No plugins available');
    });
  });

  describe('Plugin Display', () => {
    it('should display plugin name', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('test-plugin');
    });

    it('should display plugin sections', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      // Should show section headers
      expect(output).toContain('COMMANDS');
      expect(output).toContain('AGENTS');
      expect(output).toContain('SKILLS');
      expect(output).toContain('HOOKS');
      expect(output).toContain('MCPs');
    });

    it('should display command items', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('test');
      expect(output).toContain('help');
    });

    it('should display skills', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('skill-one');
      expect(output).toContain('skill-two');
    });
  });

  describe('Multi-Plugin Support', () => {
    it('should render multiple plugin tabs', () => {
      const { lastFrame } = render(<App registry={mockMultiPluginRegistry} />);
      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
      expect(output).toContain('plugin-gamma');
    });

    it('should start with first plugin active', () => {
      const { lastFrame } = render(<App registry={mockMultiPluginRegistry} />);
      const output = lastFrame();
      // First plugin's content should be visible
      expect(output).toContain('alpha');
    });

    it('should render two plugins', () => {
      const twoPluginRegistry: Registry = {
        version: '1.0.0',
        plugins: [
          mockMultiPluginRegistry.plugins[0],
          mockMultiPluginRegistry.plugins[1],
        ],
      };

      const { lastFrame } = render(<App registry={twoPluginRegistry} />);
      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
    });
  });

  describe('Tree Structure', () => {
    it('should render tree with hierarchical structure', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();

      // Root should be present
      expect(output).toContain('TEST-PLUGIN');

      // Sections should be present
      expect(output).toContain('» COMMANDS');
      expect(output).toContain('↠ AGENTS');
      expect(output).toContain('★ SKILLS');
      expect(output).toContain('⚡ HOOKS');
      expect(output).toContain('⚙ MCPs');
    });

    it('should show checkboxes for selectable items', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();

      // Should have unchecked checkboxes
      expect(output).toContain('[ ]');
    });

    it('should handle plugin with only commands', () => {
      const commandOnlyRegistry: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: 'command-plugin',
            source: '/path',
            commands: ['cmd1.md', 'cmd2.md'],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      const { lastFrame } = render(<App registry={commandOnlyRegistry} />);
      const output = lastFrame();
      expect(output).toContain('COMMANDS');
      expect(output).toContain('cmd1');
      expect(output).toContain('cmd2');
    });
  });

  describe('Props Changes', () => {
    it('should update when registry changes', () => {
      const registry1: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: 'plugin-1',
            source: '/path',
            commands: ['cmd1.md'],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      const registry2: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: 'plugin-2',
            source: '/path',
            commands: ['cmd2.md'],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      const { rerender, lastFrame } = render(<App registry={registry1} />);
      expect(lastFrame()).toContain('plugin-1');

      rerender(<App registry={registry2} />);
      expect(lastFrame()).toContain('plugin-2');
    });
  });

  describe('Component Integration', () => {
    it('should render StatusBar component', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('PLUGIN CURATOR');
      expect(output).toContain('Navigate');
    });

    it('should render PluginTabs component', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      expect(output).toContain('test-plugin');
    });

    it('should render TreeView component', () => {
      const { lastFrame } = render(<App registry={mockRegistry} />);
      const output = lastFrame();
      // TreeView should show checkboxes
      expect(output).toContain('[ ]');
    });
  });

  describe('Edge Cases', () => {
    it('should handle plugin with empty name', () => {
      const registry: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: '',
            source: '/path',
            commands: ['test.md'],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      const { lastFrame } = render(<App registry={registry} />);
      const output = lastFrame();
      expect(output).toBeDefined();
    });

    it('should handle plugin with no components', () => {
      const registry: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: 'empty-plugin',
            source: '/path',
            commands: [],
            agents: [],
            skills: [],
            hooks: [],
            mcps: [],
          },
        ],
      };

      const { lastFrame } = render(<App registry={registry} />);
      const output = lastFrame();
      expect(output).toContain('EMPTY-PLUGIN');
    });

    it('should handle very large plugin', () => {
      const largePlugin: Registry = {
        version: '1.0.0',
        plugins: [
          {
            name: 'large-plugin',
            source: '/path',
            commands: Array.from({ length: 50 }, (_, i) => `cmd${i}.md`),
            agents: Array.from({ length: 20 }, (_, i) => `agent${i}.md`),
            skills: Array.from({ length: 30 }, (_, i) => `skill${i}`),
            hooks: [],
            mcps: [],
          },
        ],
      };

      const { lastFrame } = render(<App registry={largePlugin} />);
      const output = lastFrame();
      expect(output).toBeDefined();
      expect(output).toContain('COMMANDS (50)');
    });
  });

  describe('Version Display', () => {
    it('should handle different registry versions', () => {
      const v2Registry: Registry = {
        version: '2.0.0',
        plugins: [mockRegistry.plugins[0]],
      };

      const { lastFrame } = render(<App registry={v2Registry} />);
      const output = lastFrame();
      expect(output).toBeDefined();
      expect(output).toContain('PLUGIN CURATOR');
    });
  });
});
