/**
 * Integration Tests: Apply Command - Complete Plugin Structure
 *
 * Tests that apply command creates a complete valid plugin structure:
 * - Plugin manifest (.claude-plugin/plugin.json)
 * - Command files (commands/*.md)
 * - Agent files (agents/*.md)
 * - Skill directories (skills/*)
 * - Hooks and MCPs
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { applyConfig } from '../../src/commands/apply';
import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

// Mock chalk to avoid ESM issues
jest.mock('chalk', () => {
  const chalkMock = {
    blue: jest.fn((str: string) => str),
    green: jest.fn((str: string) => str),
    cyan: jest.fn((str: string) => str),
    yellow: jest.fn((str: string) => str),
    red: jest.fn((str: string) => str),
  };
  return { default: chalkMock, ...chalkMock };
});

describe('Apply Command - Complete Plugin Structure', () => {
  let testDir: string;
  let marketplaceDir: string;
  let outputDir: string;
  let activeConfigPath: string;

  beforeEach(() => {
    // Create temporary test environment
    const timestamp = Date.now().toString();
    testDir = join(tmpdir(), 'apply-test-' + timestamp);
    marketplaceDir = join(testDir, 'marketplace/plugins');
    outputDir = join(testDir, 'output/curated');
    activeConfigPath = join(testDir, 'active-config.json');

    mkdirSync(marketplaceDir, { recursive: true });
    mkdirSync(outputDir, { recursive: true });

    // Suppress console output
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    // Cleanup
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
    jest.restoreAllMocks();
  });

  it('should create complete plugin structure with manifest', async () => {
    // Create test plugin structure
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    mkdirSync(join(pluginDir, 'agents'), { recursive: true });

    writeFileSync(
      join(pluginDir, 'commands/test-cmd.md'),
      '# Test Command\n\nTest command content'
    );

    writeFileSync(
      join(pluginDir, 'agents/test-agent.md'),
      '# Test Agent\n\nTest agent content'
    );

    // Create active-config.json
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          commands: ['commands/test-cmd.md'],
          agents: ['agents/test-agent.md'],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify single plugin manifest exists (not marketplace.json)
    const manifestPath = join(outputDir, '.claude-plugin/plugin.json');
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    expect(manifest).toMatchObject({
      name: 'curated',
      version: expect.any(String)
    });
    // Commands and agents should NOT be present (auto-discovered)
    expect(manifest).not.toHaveProperty('commands');
    expect(manifest).not.toHaveProperty('agents');
    // Should NOT have "components" field
    expect(manifest).not.toHaveProperty('components');
  });

  it('should copy/symlink command files to output', async () => {
    // Create test plugin
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });

    writeFileSync(
      join(pluginDir, 'commands/test-cmd.md'),
      '# Test Command\n\nTest command content'
    );

    // Create active-config.json
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          commands: ['commands/test-cmd.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify command file exists in namespaced directory
    const commandPath = join(outputDir, 'commands/test-plugin/test-cmd.md');
    expect(existsSync(commandPath)).toBe(true);

    const content = readFileSync(commandPath, 'utf-8');
    expect(content).toContain('Test Command');
  });

  it('should copy/symlink agent files to output', async () => {
    // Create test plugin
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'agents'), { recursive: true });

    writeFileSync(
      join(pluginDir, 'agents/test-agent.md'),
      '# Test Agent\n\nTest agent content'
    );

    // Create active-config.json
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          agents: ['agents/test-agent.md'],
          commands: [],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify agent file exists in namespaced directory
    const agentPath = join(outputDir, 'agents/test-plugin/test-agent.md');
    expect(existsSync(agentPath)).toBe(true);

    const content = readFileSync(agentPath, 'utf-8');
    expect(content).toContain('Test Agent');
  });

  it('should copy skill directories recursively to output', async () => {
    // Create test plugin with skill
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'skills/my-skill'), { recursive: true });

    writeFileSync(
      join(pluginDir, 'skills/my-skill/SKILL.md'),
      '# My Skill\n\nSkill content'
    );

    writeFileSync(
      join(pluginDir, 'skills/my-skill/helper.ts'),
      'export function help() {}'
    );

    // Create active-config.json
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          skills: ['skills/my-skill'],
          commands: [],
          agents: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify skill directory and files exist in namespaced directory
    const skillDir = join(outputDir, 'skills/test-plugin/my-skill');
    expect(existsSync(skillDir)).toBe(true);
    expect(existsSync(join(skillDir, 'SKILL.md'))).toBe(true);
    expect(existsSync(join(skillDir, 'helper.ts'))).toBe(true);

    const content = readFileSync(join(skillDir, 'SKILL.md'), 'utf-8');
    expect(content).toContain('My Skill');
  });

  it('should create directory structure for all component types', async () => {
    // Create test plugin with all types
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    mkdirSync(join(pluginDir, 'agents'), { recursive: true });
    mkdirSync(join(pluginDir, 'skills/skill1'), { recursive: true });

    writeFileSync(join(pluginDir, 'commands/cmd.md'), '# Command');
    writeFileSync(join(pluginDir, 'agents/agent.md'), '# Agent');
    writeFileSync(join(pluginDir, 'skills/skill1/SKILL.md'), '# Skill');

    // Create active-config.json
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          commands: ['commands/cmd.md'],
          agents: ['agents/agent.md'],
          skills: ['skills/skill1'],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify root directory structure (not plugins/)
    expect(existsSync(join(outputDir, 'commands'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills'))).toBe(true);
    expect(existsSync(join(outputDir, '.claude-plugin'))).toBe(true);

    // Verify files in namespaced directories
    expect(existsSync(join(outputDir, 'commands/test-plugin/cmd.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/test-plugin/agent.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills/test-plugin/skill1/SKILL.md'))).toBe(true);
  });

  it('should create plugin manifest with component counts', async () => {
    // Create test plugin with multiple components
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'commands'), { recursive: true });
    mkdirSync(join(pluginDir, 'agents'), { recursive: true });
    mkdirSync(join(pluginDir, 'skills/skill1'), { recursive: true });
    mkdirSync(join(pluginDir, 'hooks'), { recursive: true });

    writeFileSync(join(pluginDir, 'commands/cmd1.md'), '# Command 1');
    writeFileSync(join(pluginDir, 'commands/cmd2.md'), '# Command 2');
    writeFileSync(join(pluginDir, 'agents/agent1.md'), '# Agent 1');
    writeFileSync(join(pluginDir, 'skills/skill1/SKILL.md'), '# Skill 1');

    const hooksData = {
      hooks: {
        UserPromptSubmit: [
          {
            hooks: [{ type: 'command', command: '/test' }]
          }
        ]
      }
    };
    writeFileSync(join(pluginDir, 'hooks/hooks.json'), JSON.stringify(hooksData));

    // Create active-config.json with hook
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          commands: ['commands/cmd1.md', 'commands/cmd2.md'],
          agents: ['agents/agent1.md'],
          skills: ['skills/skill1'],
          hooks: [
            {
              id: 'test-plugin:UserPromptSubmit:0',
              event: 'UserPromptSubmit',
              config: {
                type: 'command',
                command: '/test'
              }
            }
          ],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify single plugin manifest has correct counts
    const manifestPath = join(outputDir, '.claude-plugin/plugin.json');
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    // Verify valid schema with paths, not counts
    // Hooks should NOT be present (auto-discovered from hooks/hooks.json)
    expect(manifest).not.toHaveProperty('hooks');
    // Commands and agents should NOT be present (auto-discovered)
    expect(manifest).not.toHaveProperty('commands');
    expect(manifest).not.toHaveProperty('agents');
    // Should NOT have "components" field
    expect(manifest).not.toHaveProperty('components');
  });

  it('should handle multiple plugins and merge components', async () => {
    // Create first plugin
    const plugin1Dir = join(marketplaceDir, 'plugin1');
    mkdirSync(join(plugin1Dir, 'commands'), { recursive: true });
    writeFileSync(join(plugin1Dir, 'commands/cmd1.md'), '# Command 1');

    // Create second plugin
    const plugin2Dir = join(marketplaceDir, 'plugin2');
    mkdirSync(join(plugin2Dir, 'agents'), { recursive: true });
    writeFileSync(join(plugin2Dir, 'agents/agent1.md'), '# Agent 1');

    // Create active-config.json with both plugins
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin1',
          source: plugin1Dir,
          commands: ['commands/cmd1.md'],
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        },
        {
          name: 'plugin2',
          source: plugin2Dir,
          commands: [],
          agents: ['agents/agent1.md'],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify both plugins' components are present in namespaced directories
    expect(existsSync(join(outputDir, 'commands/plugin1/cmd1.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/plugin2/agent1.md'))).toBe(true);

    // Verify single plugin manifest with valid schema
    const manifestPath = join(outputDir, '.claude-plugin/plugin.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    expect(manifest.name).toBe('curated');
    // Commands and agents should NOT be present (auto-discovered)
    expect(manifest).not.toHaveProperty('commands');
    expect(manifest).not.toHaveProperty('agents');
    // Should NOT have "components" field
    expect(manifest).not.toHaveProperty('components');
  });

  it('should handle gracefully when source files are missing', async () => {
    // Create active-config.json with non-existent files
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(pluginDir, { recursive: true });

    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'test-plugin',
          source: pluginDir,
          commands: ['commands/missing.md'],  // File doesn't exist
          agents: [],
          skills: [],
          hooks: [],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Run apply command - should not throw
    await expect(applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir,
      verbose: false
    })).resolves.not.toThrow();

    // Command file should not exist in namespaced directory
    expect(existsSync(join(outputDir, 'commands/test-plugin/missing.md'))).toBe(false);

    // But plugin manifest should still be created
    expect(existsSync(join(outputDir, '.claude-plugin/plugin.json'))).toBe(true);
  });

  it('should copy hook scripts to curated directory', async () => {
    // Create test plugin with hook and script
    const pluginDir = join(marketplaceDir, 'test-plugin');
    mkdirSync(join(pluginDir, 'hooks'), { recursive: true });
    mkdirSync(join(pluginDir, 'hooks-handlers'), { recursive: true });

    // Create hook script
    writeFileSync(
      join(pluginDir, 'hooks-handlers/test-hook.sh'),
      '#!/bin/bash\necho "test hook"'
    );

    // Create hooks.json
    writeFileSync(
      join(pluginDir, 'hooks/hooks.json'),
      JSON.stringify({
        hooks: {
          SessionStart: [{
            hooks: [{
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/test-hook.sh'
            }]
          }]
        }
      }, null, 2)
    );

    // Create active config with hook
    const activeConfig = {
      version: '1.0',
      plugins: [{
        name: 'test-plugin',
        source: pluginDir,
        commands: [],
        agents: [],
        skills: [],
        hooks: [{
          id: 'test-plugin:SessionStart:0',
          event: 'SessionStart',
          config: {
            type: 'command',
            command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/test-hook.sh'
          }
        }],
        mcps: []
      }]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Apply
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify script was copied
    const scriptPath = join(outputDir, 'hooks-handlers/test-hook.sh');
    expect(existsSync(scriptPath)).toBe(true);

    const content = readFileSync(scriptPath, 'utf-8');
    expect(content).toContain('test hook');
  });

  it('should copy multiple hook scripts from different plugins', async () => {
    // Create first plugin
    const plugin1Dir = join(marketplaceDir, 'plugin1');
    mkdirSync(join(plugin1Dir, 'hooks-handlers'), { recursive: true });
    writeFileSync(
      join(plugin1Dir, 'hooks-handlers/script1.sh'),
      '#!/bin/bash\necho "script1"'
    );

    // Create second plugin with different script
    const plugin2Dir = join(marketplaceDir, 'plugin2');
    mkdirSync(join(plugin2Dir, 'hooks-handlers'), { recursive: true });
    writeFileSync(
      join(plugin2Dir, 'hooks-handlers/script2.sh'),
      '#!/bin/bash\necho "script2"'
    );

    // Create active config with both hooks
    const activeConfig = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin1',
          source: plugin1Dir,
          commands: [],
          agents: [],
          skills: [],
          hooks: [{
            id: 'plugin1:SessionStart:0',
            event: 'SessionStart',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/script1.sh'
            }
          }],
          mcps: []
        },
        {
          name: 'plugin2',
          source: plugin2Dir,
          commands: [],
          agents: [],
          skills: [],
          hooks: [{
            id: 'plugin2:SessionStart:0',
            event: 'SessionStart',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/script2.sh'
            }
          }],
          mcps: []
        }
      ]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Apply
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify both scripts were copied
    expect(existsSync(join(outputDir, 'hooks-handlers/script1.sh'))).toBe(true);
    expect(existsSync(join(outputDir, 'hooks-handlers/script2.sh'))).toBe(true);

    const content1 = readFileSync(join(outputDir, 'hooks-handlers/script1.sh'), 'utf-8');
    expect(content1).toContain('script1');

    const content2 = readFileSync(join(outputDir, 'hooks-handlers/script2.sh'), 'utf-8');
    expect(content2).toContain('script2');
  });

  it('should copy all hook scripts from a single plugin with multiple hooks', async () => {
    // Create plugin with multiple hooks pointing to different scripts
    const pluginDir = join(marketplaceDir, 'multi-hook-plugin');
    mkdirSync(join(pluginDir, 'hooks-handlers'), { recursive: true });

    // Create three different hook scripts
    writeFileSync(
      join(pluginDir, 'hooks-handlers/session-start.sh'),
      '#!/bin/bash\necho "session start"'
    );
    writeFileSync(
      join(pluginDir, 'hooks-handlers/session-end.sh'),
      '#!/bin/bash\necho "session end"'
    );
    writeFileSync(
      join(pluginDir, 'hooks-handlers/tool-use.sh'),
      '#!/bin/bash\necho "tool use"'
    );

    // Create active config with multiple hooks in ONE plugin
    const activeConfig = {
      version: '1.0',
      plugins: [{
        name: 'multi-hook-plugin',
        source: pluginDir,
        commands: [],
        agents: [],
        skills: [],
        hooks: [
          {
            id: 'multi-hook-plugin:SessionStart:0',
            event: 'SessionStart',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh'
            }
          },
          {
            id: 'multi-hook-plugin:SessionEnd:0',
            event: 'SessionEnd',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-end.sh'
            }
          },
          {
            id: 'multi-hook-plugin:ToolUse:0',
            event: 'ToolUse',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks-handlers/tool-use.sh'
            }
          }
        ],
        mcps: []
      }]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Apply
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify ALL three scripts were copied
    const script1Path = join(outputDir, 'hooks-handlers/session-start.sh');
    const script2Path = join(outputDir, 'hooks-handlers/session-end.sh');
    const script3Path = join(outputDir, 'hooks-handlers/tool-use.sh');

    expect(existsSync(script1Path)).toBe(true);
    expect(existsSync(script2Path)).toBe(true);
    expect(existsSync(script3Path)).toBe(true);

    const content1 = readFileSync(script1Path, 'utf-8');
    expect(content1).toContain('session start');

    const content2 = readFileSync(script2Path, 'utf-8');
    expect(content2).toContain('session end');

    const content3 = readFileSync(script3Path, 'utf-8');
    expect(content3).toContain('tool use');
  });

  it('should extract script paths correctly from hook commands with arguments', async () => {
    // Create plugin with hooks that have command-line arguments
    const pluginDir = join(marketplaceDir, 'args-plugin');
    mkdirSync(join(pluginDir, 'hooks'), { recursive: true });

    // Create a single script used by multiple hooks with different arguments
    writeFileSync(
      join(pluginDir, 'hooks/capture-events.ts'),
      '#!/usr/bin/env node\nconsole.log(process.argv);'
    );

    // Create another script without arguments
    writeFileSync(
      join(pluginDir, 'hooks/session-summary.ts'),
      '#!/usr/bin/env node\nconsole.log("summary");'
    );

    // Create active config with hooks that have command arguments
    const activeConfig = {
      version: '1.0',
      plugins: [{
        name: 'args-plugin',
        source: pluginDir,
        commands: [],
        agents: [],
        skills: [],
        hooks: [
          {
            id: 'args-plugin:PreToolUse:0',
            event: 'PreToolUse',
            config: {
              type: 'command',
              matcher: '*',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks/capture-events.ts --event-type PreToolUse'
            }
          },
          {
            id: 'args-plugin:PostToolUse:1',
            event: 'PostToolUse',
            config: {
              type: 'command',
              matcher: '*',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks/capture-events.ts --event-type PostToolUse'
            }
          },
          {
            id: 'args-plugin:SessionEnd:2',
            event: 'SessionEnd',
            config: {
              type: 'command',
              command: '${CLAUDE_PLUGIN_ROOT}/hooks/session-summary.ts'
            }
          }
        ],
        mcps: []
      }]
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // Apply
    await applyConfig({
      configPath: activeConfigPath,
      outputDir: outputDir
    });

    // Verify scripts were copied WITHOUT arguments in filename
    const captureEventsPath = join(outputDir, 'hooks/capture-events.ts');
    const sessionSummaryPath = join(outputDir, 'hooks/session-summary.ts');

    expect(existsSync(captureEventsPath)).toBe(true);
    expect(existsSync(sessionSummaryPath)).toBe(true);

    // Verify the file with arguments should be copied ONCE (not multiple times with different arg names)
    const captureContent = readFileSync(captureEventsPath, 'utf-8');
    expect(captureContent).toContain('process.argv');

    const summaryContent = readFileSync(sessionSummaryPath, 'utf-8');
    expect(summaryContent).toContain('summary');

    // Verify malformed paths with arguments don't exist
    expect(existsSync(join(outputDir, 'hooks/capture-events.ts --event-type PreToolUse'))).toBe(false);
    expect(existsSync(join(outputDir, 'hooks/capture-events.ts --event-type PostToolUse'))).toBe(false);
  });
});
