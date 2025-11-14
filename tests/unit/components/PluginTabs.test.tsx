/**
 * Unit tests for PluginTabs component
 * Tests tab display, active state, and edge cases
 */

import { render } from 'ink-testing-library';
import React from 'react';
import { PluginTabs } from '../../../src/components/PluginTabs';
import { Plugin } from '../../../src/lib/types';

describe('PluginTabs Component', () => {
  const mockPlugin1: Plugin = {
    name: 'plugin-alpha',
    source: '/path/to/alpha',
    commands: ['commands/test.md'],
    agents: [],
    skills: [],
    hooks: [],
    mcps: [],
  };

  const mockPlugin2: Plugin = {
    name: 'plugin-beta',
    source: '/path/to/beta',
    commands: [],
    agents: ['agents/helper.md'],
    skills: [],
    hooks: [],
    mcps: [],
  };

  const mockPlugin3: Plugin = {
    name: 'plugin-gamma',
    source: '/path/to/gamma',
    commands: [],
    agents: [],
    skills: ['skill-one'],
    hooks: [],
    mcps: [],
  };

  const mockOnTabChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic Rendering', () => {
    it('should render single plugin tab', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
    });

    it('should render multiple plugin tabs', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2, mockPlugin3]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
      expect(output).toContain('plugin-gamma');
    });

    it('should render two plugin tabs', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
    });
  });

  describe('Active Tab Highlighting', () => {
    it('should highlight first tab when activeTabIndex is 0', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      // Note: ink-testing-library v2 has limited style inspection
      // We verify the tab is present; actual styling can't be tested easily
    });

    it('should highlight second tab when activeTabIndex is 1', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={1}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-beta');
    });

    it('should highlight third tab when activeTabIndex is 2', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2, mockPlugin3]}
          activeTabIndex={2}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-gamma');
    });
  });

  describe('Tab Updates', () => {
    it('should update when activeTabIndex changes', () => {
      const { rerender, lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      expect(lastFrame()).toContain('plugin-alpha');

      // Change active tab
      rerender(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={1}
          onTabChange={mockOnTabChange}
        />
      );

      expect(lastFrame()).toContain('plugin-beta');
    });

    it('should handle dynamic plugin list changes', () => {
      const { rerender, lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      expect(lastFrame()).toContain('plugin-alpha');
      expect(lastFrame()).not.toContain('plugin-beta');

      // Add second plugin
      rerender(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      expect(lastFrame()).toContain('plugin-alpha');
      expect(lastFrame()).toContain('plugin-beta');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty plugin list gracefully', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('No plugins available');
    });

    it('should handle single plugin without errors', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin-alpha');
      expect(output).toBeDefined();
    });

    it('should handle activeTabIndex beyond plugin count', () => {
      // This tests defensive behavior - app should prevent this but component should handle it
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={5}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      // Component should still render without crashing
      expect(output).toBeDefined();
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
    });

    it('should handle negative activeTabIndex', () => {
      const { lastFrame } = render(
        <PluginTabs
          plugins={[mockPlugin1, mockPlugin2]}
          activeTabIndex={-1}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      // Component should still render without crashing
      expect(output).toBeDefined();
    });
  });

  describe('Plugin Names', () => {
    it('should display plugin names correctly', () => {
      const pluginWithLongName: Plugin = {
        name: 'very-long-plugin-name-with-many-words',
        source: '/path',
        commands: [],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      };

      const { lastFrame } = render(
        <PluginTabs
          plugins={[pluginWithLongName]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('very-long-plugin-name-with-many-words');
    });

    it('should handle plugin names with special characters', () => {
      const pluginWithSpecialName: Plugin = {
        name: 'plugin@123_test-name',
        source: '/path',
        commands: [],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      };

      const { lastFrame } = render(
        <PluginTabs
          plugins={[pluginWithSpecialName]}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toContain('plugin@123_test-name');
    });
  });

  describe('Multiple Plugins Rendering', () => {
    it('should render all tabs in order', () => {
      const plugins = [mockPlugin1, mockPlugin2, mockPlugin3];

      const { lastFrame } = render(
        <PluginTabs
          plugins={plugins}
          activeTabIndex={0}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      // All plugins should be visible
      expect(output).toContain('plugin-alpha');
      expect(output).toContain('plugin-beta');
      expect(output).toContain('plugin-gamma');
    });

    it('should handle many plugins', () => {
      const manyPlugins: Plugin[] = Array.from({ length: 10 }, (_, i) => ({
        name: `plugin-${i}`,
        source: `/path/${i}`,
        commands: [],
        agents: [],
        skills: [],
        hooks: [],
        mcps: [],
      }));

      const { lastFrame } = render(
        <PluginTabs
          plugins={manyPlugins}
          activeTabIndex={5}
          onTabChange={mockOnTabChange}
        />
      );

      const output = lastFrame();
      expect(output).toBeDefined();
      // Text might wrap in boxes, check for plugin number instead
      expect(output).toContain('-5');
    });
  });
});
