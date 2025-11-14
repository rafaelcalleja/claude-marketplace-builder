/**
 * End-to-End Integration Test: Multiple Local Marketplaces
 *
 * This test verifies the complete workflow:
 * 1. Create multiple local marketplace structures with plugins
 * 2. Add marketplaces to registry (discover plugins)
 * 3. Create active-config.json with 3+ of each component type
 * 4. Execute apply command
 * 5. Verify complete output structure (commands, agents, skills, hooks, MCPs)
 * 6. Verify plugin.json, hooks.json, and .mcp.json are correctly generated
 *
 * Test is idempotent - creates and cleans up all temporary files.
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { mkdirSync, writeFileSync, existsSync, rmSync, readFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { execSync } from 'child_process';

describe('E2E: Multiple Local Marketplaces', () => {
  const timestamp = Date.now().toString();
  const testRoot = join(tmpdir(), `marketplace-e2e-${timestamp}`);

  // Marketplace directories
  const marketplace1 = join(testRoot, 'marketplace-1/plugins');
  const marketplace2 = join(testRoot, 'marketplace-2/plugins');

  // Working directories
  const workDir = join(testRoot, 'work');
  const outputDir = join(testRoot, 'output/curated');
  const registryPath = join(workDir, 'registry.json');
  const activeConfigPath = join(workDir, 'active-config.json');

  beforeAll(() => {
    console.log('Setting up E2E test in:', testRoot);
    // Create test structure
    mkdirSync(marketplace1, { recursive: true });
    mkdirSync(marketplace2, { recursive: true });
    mkdirSync(workDir, { recursive: true });
    mkdirSync(outputDir, { recursive: true });

    // ========================================
    // MARKETPLACE 1: Plugin "dev-tools"
    // ========================================
    const devToolsDir = join(marketplace1, 'dev-tools');

    // Commands (3)
    mkdirSync(join(devToolsDir, 'commands'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'commands/analyze.md'),
      '# Analyze Code\n\nAnalyze code quality and patterns.'
    );
    writeFileSync(
      join(devToolsDir, 'commands/refactor.md'),
      '# Refactor Code\n\nRefactor code for better maintainability.'
    );
    writeFileSync(
      join(devToolsDir, 'commands/test.md'),
      '# Run Tests\n\nExecute test suite.'
    );

    // Agents (3)
    mkdirSync(join(devToolsDir, 'agents'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'agents/code-reviewer.md'),
      '# Code Reviewer\n\nReview code for best practices.'
    );
    writeFileSync(
      join(devToolsDir, 'agents/architect.md'),
      '# Software Architect\n\nDesign system architecture.'
    );
    writeFileSync(
      join(devToolsDir, 'agents/debugger.md'),
      '# Debugger Agent\n\nHelp debug issues.'
    );

    // Skills (3)
    mkdirSync(join(devToolsDir, 'skills/testing'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'skills/testing/SKILL.md'),
      '# Testing Skill\n\nWrite comprehensive tests.'
    );

    mkdirSync(join(devToolsDir, 'skills/design-patterns'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'skills/design-patterns/SKILL.md'),
      '# Design Patterns\n\nApply design patterns.'
    );

    mkdirSync(join(devToolsDir, 'skills/performance'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'skills/performance/SKILL.md'),
      '# Performance Optimization\n\nOptimize code performance.'
    );

    // Hooks (3)
    mkdirSync(join(devToolsDir, 'hooks'), { recursive: true });
    writeFileSync(
      join(devToolsDir, 'hooks/pre-commit.sh'),
      '#!/bin/bash\necho "Running pre-commit checks..."'
    );
    writeFileSync(
      join(devToolsDir, 'hooks/post-test.sh'),
      '#!/bin/bash\necho "Post-test cleanup..."'
    );
    writeFileSync(
      join(devToolsDir, 'hooks/hooks.json'),
      JSON.stringify({
        hooks: {
          PreToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  matcher: 'Edit|Write',
                  command: '${CLAUDE_PLUGIN_ROOT}/hooks/pre-commit.sh'
                }
              ],
              matcher: 'Edit|Write'
            }
          ],
          PostToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  matcher: 'Bash',
                  command: '${CLAUDE_PLUGIN_ROOT}/hooks/post-test.sh'
                }
              ],
              matcher: 'Bash'
            }
          ],
          SessionStart: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo "Session started"'
                }
              ]
            }
          ]
        }
      }, null, 2)
    );

    // MCPs (3)
    writeFileSync(
      join(devToolsDir, '.mcp.json'),
      JSON.stringify({
        mcpServers: {
          'git-server': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-git']
          },
          'filesystem': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-filesystem']
          },
          'sqlite': {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-sqlite']
          }
        }
      }, null, 2)
    );

    // plugin.json for dev-tools
    writeFileSync(
      join(devToolsDir, 'plugin.json'),
      JSON.stringify({
        name: 'dev-tools',
        version: '1.0.0',
        description: 'Development tools plugin'
      }, null, 2)
    );

    // ========================================
    // MARKETPLACE 2: Plugin "ai-helpers"
    // ========================================
    const aiHelpersDir = join(marketplace2, 'ai-helpers');

    // Commands (4)
    mkdirSync(join(aiHelpersDir, 'commands'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'commands/summarize.md'),
      '# Summarize\n\nSummarize content.'
    );
    writeFileSync(
      join(aiHelpersDir, 'commands/explain.md'),
      '# Explain\n\nExplain concepts.'
    );
    writeFileSync(
      join(aiHelpersDir, 'commands/translate.md'),
      '# Translate\n\nTranslate text.'
    );
    writeFileSync(
      join(aiHelpersDir, 'commands/brainstorm.md'),
      '# Brainstorm\n\nGenerate ideas.'
    );

    // Agents (4)
    mkdirSync(join(aiHelpersDir, 'agents'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'agents/researcher.md'),
      '# Researcher\n\nConduct research.'
    );
    writeFileSync(
      join(aiHelpersDir, 'agents/writer.md'),
      '# Writer\n\nWrite content.'
    );
    writeFileSync(
      join(aiHelpersDir, 'agents/editor.md'),
      '# Editor\n\nEdit and improve text.'
    );
    writeFileSync(
      join(aiHelpersDir, 'agents/analyst.md'),
      '# Analyst\n\nAnalyze data and trends.'
    );

    // Skills (4)
    mkdirSync(join(aiHelpersDir, 'skills/research'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'skills/research/SKILL.md'),
      '# Research Skill\n\nDeep research capabilities.'
    );

    mkdirSync(join(aiHelpersDir, 'skills/writing'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'skills/writing/SKILL.md'),
      '# Writing Skill\n\nProfessional writing.'
    );

    mkdirSync(join(aiHelpersDir, 'skills/analysis'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'skills/analysis/SKILL.md'),
      '# Analysis Skill\n\nData analysis.'
    );

    mkdirSync(join(aiHelpersDir, 'skills/creativity'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'skills/creativity/SKILL.md'),
      '# Creativity Skill\n\nCreative thinking.'
    );

    // Hooks (4)
    mkdirSync(join(aiHelpersDir, 'hooks'), { recursive: true });
    writeFileSync(
      join(aiHelpersDir, 'hooks/log-query.sh'),
      '#!/bin/bash\necho "Logging query..."'
    );
    writeFileSync(
      join(aiHelpersDir, 'hooks/hooks.json'),
      JSON.stringify({
        hooks: {
          PreResponse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: '${CLAUDE_PLUGIN_ROOT}/hooks/log-query.sh'
                }
              ]
            }
          ],
          PostResponse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo "Response completed"'
                }
              ]
            }
          ],
          SessionEnd: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo "AI session ended"'
                }
              ]
            }
          ],
          UserPromptSubmit: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo "User prompt submitted"'
                }
              ]
            }
          ]
        }
      }, null, 2)
    );

    // MCPs (4)
    writeFileSync(
      join(aiHelpersDir, '.mcp.json'),
      JSON.stringify({
        mcpServers: {
          'web-search': {
            type: 'http',
            url: 'https://search-api.example.com',
            headers: {
              'Authorization': 'Bearer test-token'
            }
          },
          'knowledge-base': {
            command: 'npx',
            args: ['-y', '@company/knowledge-mcp']
          },
          'analytics': {
            type: 'http',
            url: 'https://analytics.example.com/mcp'
          },
          'cache-server': {
            command: 'node',
            args: ['./cache-server.js']
          }
        }
      }, null, 2)
    );

    // plugin.json for ai-helpers
    writeFileSync(
      join(aiHelpersDir, 'plugin.json'),
      JSON.stringify({
        name: 'ai-helpers',
        version: '2.0.0',
        description: 'AI helper utilities'
      }, null, 2)
    );

    // ========================================
    // ========================================
    // Initialize empty registry
    // ========================================
    writeFileSync(
      registryPath,
      JSON.stringify({ version: '1.0', plugins: [] }, null, 2)
    );

    // ========================================
    // ADD PLUGINS TO REGISTRY
    // ========================================
    execSync(
      `npx tsx src/cli.ts add-plugin "${join(marketplace1, 'dev-tools')}" --registry "${registryPath}" --yes`,
      { cwd: process.cwd(), stdio: 'pipe' }
    );

    execSync(
      `npx tsx src/cli.ts add-plugin "${join(marketplace2, 'ai-helpers')}" --registry "${registryPath}" --yes`,
      { cwd: process.cwd(), stdio: 'pipe' }
    );

    // ========================================
    // CREATE ACTIVE-CONFIG
    // ========================================
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8'));
    const activeConfig = {
      version: '1.0',
      plugins: registry.plugins.map((plugin: any) => ({
        name: plugin.name,
        source: plugin.source,
        commands: plugin.commands.slice(0, 3),
        agents: plugin.agents.slice(0, 3),
        skills: plugin.skills.slice(0, 3),
        hooks: plugin.hooks.slice(0, 3),
        mcps: plugin.mcps.slice(0, 3)
      }))
    };
    writeFileSync(activeConfigPath, JSON.stringify(activeConfig, null, 2));

    // ========================================
    // EXECUTE APPLY COMMAND
    // ========================================
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd(), stdio: 'pipe' }
    );

    console.log('Setup complete. Output dir:', outputDir);
  });

  afterAll(() => {
    // Cleanup all temporary files
    if (existsSync(testRoot)) {
      rmSync(testRoot, { recursive: true, force: true });
    }
  });

  it('should add both plugins and discover all components', () => {
    // Verify registry was populated in beforeAll
    const registry = JSON.parse(readFileSync(registryPath, 'utf-8'));
    expect(registry.plugins).toHaveLength(2);

    const devTools = registry.plugins.find((p: any) => p.name === 'dev-tools');
    const aiHelpers = registry.plugins.find((p: any) => p.name === 'ai-helpers');

    expect(devTools).toBeDefined();
    expect(aiHelpers).toBeDefined();

    // Verify dev-tools discovery
    expect(devTools.commands).toHaveLength(3);
    expect(devTools.agents).toHaveLength(3);
    expect(devTools.skills).toHaveLength(3);
    expect(devTools.hooks).toHaveLength(3);
    expect(devTools.mcps).toHaveLength(3);

    // Verify ai-helpers discovery
    expect(aiHelpers.commands).toHaveLength(4);
    expect(aiHelpers.agents).toHaveLength(4);
    expect(aiHelpers.skills).toHaveLength(4);
    expect(aiHelpers.hooks).toHaveLength(4);
    expect(aiHelpers.mcps).toHaveLength(4);
  });

  it('should create active-config with 3+ components from each plugin', () => {
    // Verify active-config was created in beforeAll
    const saved = JSON.parse(readFileSync(activeConfigPath, 'utf-8'));
    expect(saved.plugins).toHaveLength(2);

    // Each plugin should have exactly 3 of each type
    saved.plugins.forEach((plugin: any) => {
      expect(plugin.commands).toHaveLength(3);
      expect(plugin.agents).toHaveLength(3);
      expect(plugin.skills).toHaveLength(3);
      expect(plugin.hooks).toHaveLength(3);
      expect(plugin.mcps).toHaveLength(3);
    });
  });

  it('should apply configuration and create complete output structure', () => {
    // Verify output structure was created in beforeAll
    // Verify root structure exists
    expect(existsSync(join(outputDir, '.claude-plugin'))).toBe(true);
    expect(existsSync(join(outputDir, 'commands'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills'))).toBe(true);
    expect(existsSync(join(outputDir, 'hooks'))).toBe(true);
    expect(existsSync(join(outputDir, '.mcp.json'))).toBe(true);
  });

  it('should namespace commands from both plugins correctly', () => {
    // dev-tools commands
    expect(existsSync(join(outputDir, 'commands/dev-tools/analyze.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'commands/dev-tools/refactor.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'commands/dev-tools/test.md'))).toBe(true);

    // ai-helpers commands (first 3 discovered: brainstorm, explain, summarize)
    expect(existsSync(join(outputDir, 'commands/ai-helpers/brainstorm.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'commands/ai-helpers/explain.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'commands/ai-helpers/summarize.md'))).toBe(true);

    // Verify content
    const analyzeContent = readFileSync(
      join(outputDir, 'commands/dev-tools/analyze.md'),
      'utf-8'
    );
    expect(analyzeContent).toContain('Analyze Code');
  });

  it('should namespace agents from both plugins correctly', () => {
    // dev-tools agents
    expect(existsSync(join(outputDir, 'agents/dev-tools/code-reviewer.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/dev-tools/architect.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/dev-tools/debugger.md'))).toBe(true);

    // ai-helpers agents (first 3 discovered: analyst, editor, researcher)
    expect(existsSync(join(outputDir, 'agents/ai-helpers/analyst.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/ai-helpers/editor.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/ai-helpers/researcher.md'))).toBe(true);

    // Verify content
    const researcherContent = readFileSync(
      join(outputDir, 'agents/ai-helpers/researcher.md'),
      'utf-8'
    );
    expect(researcherContent).toContain('Researcher');
  });

  it('should namespace skills from both plugins correctly', () => {
    // Verify that at least 6 skill directories exist (3 from each plugin)
    const skillsDir = join(outputDir, 'skills');
    expect(existsSync(skillsDir)).toBe(true);

    // dev-tools skills
    expect(existsSync(join(outputDir, 'skills/dev-tools/testing/SKILL.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills/dev-tools/design-patterns/SKILL.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills/dev-tools/performance/SKILL.md'))).toBe(true);

    // ai-helpers skills - at least 3 should exist
    const aiHelpersSkillsDir = join(outputDir, 'skills/ai-helpers');
    expect(existsSync(aiHelpersSkillsDir)).toBe(true);

    const aiHelpersSkills = existsSync(aiHelpersSkillsDir)
      ? require('fs').readdirSync(aiHelpersSkillsDir, { withFileTypes: true })
          .filter((d: any) => d.isDirectory())
          .map((d: any) => d.name)
      : [];

    expect(aiHelpersSkills.length).toBeGreaterThanOrEqual(3);

    // Verify content
    const testingContent = readFileSync(
      join(outputDir, 'skills/dev-tools/testing/SKILL.md'),
      'utf-8'
    );
    expect(testingContent).toContain('Testing Skill');
  });

  it('should merge hooks.json from both plugins at root level', () => {
    const hooksPath = join(outputDir, 'hooks/hooks.json');
    expect(existsSync(hooksPath)).toBe(true);

    const hooksConfig = JSON.parse(readFileSync(hooksPath, 'utf-8'));

    // Should have hooks from both plugins (3 from each = 6 total)
    // dev-tools: PreToolUse, PostToolUse, SessionStart
    // ai-helpers: PreResponse, PostResponse, SessionEnd (first 3 discovered)
    expect(hooksConfig.hooks.PreToolUse).toBeDefined();
    expect(hooksConfig.hooks.PostToolUse).toBeDefined();
    expect(hooksConfig.hooks.SessionStart).toBeDefined();
    expect(hooksConfig.hooks.PreResponse).toBeDefined();
    expect(hooksConfig.hooks.PostResponse).toBeDefined();
    expect(hooksConfig.hooks.SessionEnd).toBeDefined();
  });

  it('should copy hook scripts from both plugins', () => {
    // dev-tools hooks
    expect(existsSync(join(outputDir, 'hooks/pre-commit.sh'))).toBe(true);
    expect(existsSync(join(outputDir, 'hooks/post-test.sh'))).toBe(true);

    // ai-helpers hooks
    expect(existsSync(join(outputDir, 'hooks/log-query.sh'))).toBe(true);
  });

  it('should merge .mcp.json from both plugins at root level', () => {
    const mcpPath = join(outputDir, '.mcp.json');
    expect(existsSync(mcpPath)).toBe(true);

    const mcpConfig = JSON.parse(readFileSync(mcpPath, 'utf-8'));

    // Should have 6 MCPs total (3 from each plugin)
    expect(Object.keys(mcpConfig.mcpServers)).toHaveLength(6);

    // dev-tools MCPs
    expect(mcpConfig.mcpServers['git-server']).toBeDefined();
    expect(mcpConfig.mcpServers['filesystem']).toBeDefined();
    expect(mcpConfig.mcpServers['sqlite']).toBeDefined();

    // ai-helpers MCPs
    expect(mcpConfig.mcpServers['web-search']).toBeDefined();
    expect(mcpConfig.mcpServers['knowledge-base']).toBeDefined();
    expect(mcpConfig.mcpServers['analytics']).toBeDefined();
  });

  it('should create plugin.json with correct structure', () => {
    const pluginJsonPath = join(outputDir, '.claude-plugin/plugin.json');
    expect(existsSync(pluginJsonPath)).toBe(true);

    const pluginJson = JSON.parse(readFileSync(pluginJsonPath, 'utf-8'));

    expect(pluginJson.name).toBe('curated');
    expect(pluginJson.version).toBe('1.0.0');
    expect(pluginJson.mcpServers).toBe('./.mcp.json');

    // Should reference 6 skills (3 from each plugin)
    expect(pluginJson.skills).toHaveLength(6);

    // Verify at least one skill from each plugin is listed
    const hasDevToolsSkill = pluginJson.skills.some((s: string) => s.includes('dev-tools'));
    const hasAiHelpersSkill = pluginJson.skills.some((s: string) => s.includes('ai-helpers'));

    expect(hasDevToolsSkill).toBe(true);
    expect(hasAiHelpersSkill).toBe(true);
  });

  it('should create marketplace.json with plugin references', () => {
    const marketplaceJsonPath = join(outputDir, '.claude-plugin/marketplace.json');
    expect(existsSync(marketplaceJsonPath)).toBe(true);

    const marketplaceJson = JSON.parse(readFileSync(marketplaceJsonPath, 'utf-8'));

    // marketplace.json lists the curated plugin itself, not the source plugins
    expect(marketplaceJson.plugins).toHaveLength(1);
    expect(marketplaceJson.plugins[0].name).toBe('curated');
    expect(marketplaceJson.plugins[0].source).toBe('./');
  });

  it('should be idempotent - running apply twice produces same result', () => {
    // Run apply again (first run was in beforeAll)
    execSync(
      `npx tsx src/cli.ts apply --config "${activeConfigPath}" --output "${outputDir}"`,
      { cwd: process.cwd(), stdio: 'pipe' }
    );

    // Verify structure is still correct
    expect(existsSync(join(outputDir, 'commands/dev-tools/analyze.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'agents/ai-helpers/researcher.md'))).toBe(true);

    const pluginJson = JSON.parse(
      readFileSync(join(outputDir, '.claude-plugin/plugin.json'), 'utf-8')
    );
    expect(pluginJson.skills).toHaveLength(6);

    const mcpConfig = JSON.parse(
      readFileSync(join(outputDir, '.mcp.json'), 'utf-8')
    );
    expect(Object.keys(mcpConfig.mcpServers)).toHaveLength(6);
  });
});
