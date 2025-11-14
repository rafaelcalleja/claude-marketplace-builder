/**
 * Unit tests for tree-utils module
 * Tests buildTreeData and flattenTree functions
 */

import { buildTreeData, flattenTree } from '../../src/lib/tree-utils';
import { Plugin, TreeNode } from '../../src/lib/types';

describe('tree-utils', () => {
  describe('buildTreeData', () => {
    it('should create tree structure for plugin with commands', () => {
      const plugin: Plugin = {
        name: 'test-plugin',
        source: 'local',
        commands: ['commands/foo.md', 'commands/bar.md'],
      };

      const tree = buildTreeData(plugin);

      expect(tree.name).toBe('TEST-PLUGIN');
      expect(tree.id).toBe('test-plugin:root');
      expect(tree.extended).toBe(true); // Root should be expanded
      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].name).toBe('» COMMANDS (2)');
      expect(tree.children![0].extended).toBe(true); // Section should be expanded by default
      expect(tree.children![0].children).toHaveLength(2);
      expect(tree.children![0].children![0].id).toBe('test-plugin:command:commands/foo.md');
    });

    it('should create tree structure for plugin with agents', () => {
      const plugin: Plugin = {
        name: 'test-plugin',
        source: 'local',
        agents: ['agents/helper.md'],
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].name).toBe('↠ AGENTS (1)');
      expect(tree.children![0].extended).toBe(true); // Section should be expanded by default
      expect(tree.children![0].children![0].name).toBe('helper');
    });

    it('should create tree structure for plugin with skills', () => {
      const plugin: Plugin = {
        name: 'test-plugin',
        source: 'local',
        skills: ['skill-one', 'skill-two'],
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].name).toBe('★ SKILLS (2)');
      expect(tree.children![0].extended).toBe(true); // Section should be expanded by default
      expect(tree.children![0].children).toHaveLength(2);
    });

    it('should create tree structure for plugin with hooks', () => {
      const plugin: Plugin = {
        name: 'test-plugin',
        source: 'local',
        hooks: [
          {
            id: 'hook-1',
            event: 'pre-commit',
            config: {
              type: 'command',
              matcher: '*.ts',
              command: 'npm run lint',
            },
          },
        ],
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].name).toBe('⚡ HOOKS (1)');
      expect(tree.children![0].extended).toBe(true); // Section should be expanded by default
      expect(tree.children![0].children![0].name).toContain('pre-commit');
      expect(tree.children![0].children![0].id).toBe('test-plugin:hook:pre-commit:0');
    });

    it('should create tree structure for plugin with MCPs', () => {
      const plugin: Plugin = {
        name: 'test-plugin',
        source: 'local',
        mcps: [
          {
            id: 'mcp-1',
            name: 'filesystem',
            config: {
              command: 'npx mcp-server-fs',
            },
          },
        ],
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].name).toBe('⚙ MCPs (1)');
      expect(tree.children![0].extended).toBe(true); // Section should be expanded by default
      expect(tree.children![0].children![0].name).toContain('filesystem');
    });

    it('should create tree with multiple section types', () => {
      const plugin: Plugin = {
        name: 'full-plugin',
        source: 'local',
        commands: ['cmd.md'],
        agents: ['agent.md'],
        skills: ['skill'],
        hooks: [{ id: 'h1', event: 'pre', config: { type: 'command', command: 'test' } }],
        mcps: [{ id: 'm1', name: 'mcp', config: { command: 'mcp' } }],
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(5);
      expect(tree.children!.map((c) => c.name)).toEqual([
        '» COMMANDS (1)',
        '↠ AGENTS (1)',
        '★ SKILLS (1)',
        '⚡ HOOKS (1)',
        '⚙ MCPs (1)',
      ]);
      // All sections should be expanded by default
      tree.children!.forEach((section) => {
        expect(section.extended).toBe(true);
      });
    });

    it('should handle empty plugin', () => {
      const plugin: Plugin = {
        name: 'empty',
        source: 'local',
      };

      const tree = buildTreeData(plugin);

      expect(tree.children).toHaveLength(0);
    });
  });

  describe('flattenTree', () => {
    it('should flatten single root node', () => {
      const node: TreeNode = {
        name: 'ROOT',
        id: 'root:root',
        extended: true,
      };

      const flat = flattenTree(node);

      expect(flat).toHaveLength(1);
      expect(flat[0].id).toBe('root:root');
      expect(flat[0].depth).toBe(0);
      expect(flat[0].isSelectable).toBe(false);
    });

    it('should flatten tree with children', () => {
      const node: TreeNode = {
        name: 'ROOT',
        id: 'root:root',
        children: [
          {
            name: 'Section',
            id: 'root:section:test',
            children: [
              { name: 'Child 1', id: 'root:command:c1' },
              { name: 'Child 2', id: 'root:command:c2' },
            ],
            extended: true,
          },
        ],
        extended: true,
      };

      const flat = flattenTree(node);

      expect(flat).toHaveLength(4);
      expect(flat[0].depth).toBe(0); // ROOT
      expect(flat[1].depth).toBe(1); // Section
      expect(flat[2].depth).toBe(2); // Child 1
      expect(flat[3].depth).toBe(2); // Child 2
    });

    it('should mark section and root nodes as not selectable', () => {
      const node: TreeNode = {
        name: 'ROOT',
        id: 'plugin:root',
        children: [
          {
            name: 'Section',
            id: 'plugin:section:commands',
            children: [{ name: 'Command', id: 'plugin:command:test' }],
            extended: true,
          },
        ],
        extended: true,
      };

      const flat = flattenTree(node);

      expect(flat[0].isSelectable).toBe(false); // Root
      expect(flat[1].isSelectable).toBe(false); // Section
      expect(flat[2].isSelectable).toBe(true); // Command
    });

    it('should respect extended flag', () => {
      const node: TreeNode = {
        name: 'ROOT',
        id: 'root:root',
        children: [
          {
            name: 'Collapsed',
            id: 'root:section:collapsed',
            children: [{ name: 'Hidden', id: 'root:command:hidden' }],
            extended: false, // Not expanded
          },
        ],
        extended: true,
      };

      const flat = flattenTree(node);

      expect(flat).toHaveLength(2); // Only root and collapsed section, not children
      expect(flat.map((i) => i.name)).toEqual(['ROOT', 'Collapsed']);
    });

    it('should handle deep nesting', () => {
      const node: TreeNode = {
        name: 'L0',
        id: 'l0',
        children: [
          {
            name: 'L1',
            id: 'l1',
            children: [
              {
                name: 'L2',
                id: 'l2',
                children: [{ name: 'L3', id: 'l3' }],
                extended: true,
              },
            ],
            extended: true,
          },
        ],
        extended: true,
      };

      const flat = flattenTree(node);

      expect(flat).toHaveLength(4);
      expect(flat.map((i) => i.depth)).toEqual([0, 1, 2, 3]);
    });

    it('should preserve node references', () => {
      const childNode: TreeNode = { name: 'Child', id: 'child' };
      const parentNode: TreeNode = {
        name: 'Parent',
        id: 'parent',
        children: [childNode],
        extended: true,
      };

      const flat = flattenTree(parentNode);

      expect(flat[0].node).toBe(parentNode);
      expect(flat[1].node).toBe(childNode);
    });
  });
});
