import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { mkdir, writeFile, rm, readFile } from 'fs/promises';
import { join } from 'path';
import { execSync } from 'child_process';
import { existsSync } from 'fs';

describe('Apply - Skills Structure', () => {
  const testDir = join(__dirname, '../fixtures/test-apply-skills');
  const outputDir = join(testDir, 'output');
  const plugin1Dir = join(testDir, 'plugin1');

  beforeEach(async () => {
    await mkdir(testDir, { recursive: true });
    await mkdir(plugin1Dir, { recursive: true });
    await mkdir(outputDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should copy skills with plugin namespace and declare in plugin.json', async () => {
    // Create plugin with skill
    const skillDir = join(plugin1Dir, 'skills/rag-implementation');
    await mkdir(skillDir, { recursive: true });
    await writeFile(
      join(skillDir, 'SKILL.md'),
      '---\nname: "rag-implementation"\ndescription: "RAG implementation patterns"\n---\n# RAG Implementation\n'
    );

    const config = {
      version: '1.0',
      plugins: [
        {
          name: 'llm-app-dev',
          source: plugin1Dir,
          commands: [],
          agents: [],
          skills: ['skills/rag-implementation'],
          hooks: [],
          mcps: []
        }
      ]
    };

    const configPath = join(testDir, 'active-config.json');
    await writeFile(configPath, JSON.stringify(config, null, 2));

    execSync(`npx tsx src/cli.ts apply --config ${configPath} --output ${outputDir}`, {
      cwd: join(__dirname, '../..'),
      stdio: 'pipe'
    });

    // Skills should be namespaced: skills/{plugin-name}/{skill-name}/SKILL.md
    const skillPath = join(outputDir, 'skills/llm-app-dev/rag-implementation/SKILL.md');
    expect(existsSync(skillPath)).toBe(true);

    // plugin.json should declare the skill path explicitly
    const pluginJson = JSON.parse(
      await readFile(join(outputDir, '.claude-plugin/plugin.json'), 'utf-8')
    );
    expect(pluginJson.skills).toContain('./skills/llm-app-dev/rag-implementation');
  });

  it('should handle skill name collisions by namespacing both plugins', async () => {
    // Plugin 1 with rag-implementation
    const skill1Dir = join(plugin1Dir, 'skills/rag-implementation');
    await mkdir(skill1Dir, { recursive: true });
    await writeFile(
      join(skill1Dir, 'SKILL.md'),
      '---\nname: "rag-implementation"\ndescription: "Plugin 1 RAG"\n---\n# Plugin 1 RAG\n'
    );

    // Plugin 2 with same skill name
    const plugin2Dir = join(testDir, 'plugin2');
    const skill2Dir = join(plugin2Dir, 'skills/rag-implementation');
    await mkdir(skill2Dir, { recursive: true });
    await writeFile(
      join(skill2Dir, 'SKILL.md'),
      '---\nname: "rag-implementation"\ndescription: "Plugin 2 RAG"\n---\n# Plugin 2 RAG\n'
    );

    const config = {
      version: '1.0',
      plugins: [
        {
          name: 'plugin1',
          source: plugin1Dir,
          skills: ['skills/rag-implementation'],
          commands: [],
          agents: [],
          hooks: [],
          mcps: []
        },
        {
          name: 'plugin2',
          source: plugin2Dir,
          skills: ['skills/rag-implementation'],
          commands: [],
          agents: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const configPath = join(testDir, 'active-config.json');
    await writeFile(configPath, JSON.stringify(config, null, 2));

    execSync(`npx tsx src/cli.ts apply --config ${configPath} --output ${outputDir}`, {
      cwd: join(__dirname, '../..'),
      stdio: 'pipe'
    });

    // Both skills should coexist with namespace
    const skill1Path = join(outputDir, 'skills/plugin1/rag-implementation/SKILL.md');
    const skill2Path = join(outputDir, 'skills/plugin2/rag-implementation/SKILL.md');

    expect(existsSync(skill1Path)).toBe(true);
    expect(existsSync(skill2Path)).toBe(true);

    const content1 = await readFile(skill1Path, 'utf-8');
    const content2 = await readFile(skill2Path, 'utf-8');

    expect(content1).toContain('Plugin 1 RAG');
    expect(content2).toContain('Plugin 2 RAG');

    // plugin.json should declare both skills
    const pluginJson = JSON.parse(
      await readFile(join(outputDir, '.claude-plugin/plugin.json'), 'utf-8')
    );
    expect(pluginJson.skills).toContain('./skills/plugin1/rag-implementation');
    expect(pluginJson.skills).toContain('./skills/plugin2/rag-implementation');
  });

  it('should copy multiple skills from single plugin with namespace', async () => {
    // Create multiple skills
    const skills = ['rag-implementation', 'prompt-engineering', 'llm-evaluation'];

    for (const skillName of skills) {
      const skillDir = join(plugin1Dir, `skills/${skillName}`);
      await mkdir(skillDir, { recursive: true });
      await writeFile(
        join(skillDir, 'SKILL.md'),
        `---\nname: "${skillName}"\ndescription: "${skillName} description"\n---\n# ${skillName}\n`
      );
    }

    const config = {
      version: '1.0',
      plugins: [
        {
          name: 'llm-dev',
          source: plugin1Dir,
          skills: skills.map(s => `skills/${s}`),
          commands: [],
          agents: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const configPath = join(testDir, 'active-config.json');
    await writeFile(configPath, JSON.stringify(config, null, 2));

    execSync(`npx tsx src/cli.ts apply --config ${configPath} --output ${outputDir}`, {
      cwd: join(__dirname, '../..'),
      stdio: 'pipe'
    });

    // All skills should be under skills/{plugin-name}/
    for (const skillName of skills) {
      const skillPath = join(outputDir, `skills/llm-dev/${skillName}/SKILL.md`);
      expect(existsSync(skillPath)).toBe(true);
    }

    // plugin.json should declare all skill paths
    const pluginJson = JSON.parse(
      await readFile(join(outputDir, '.claude-plugin/plugin.json'), 'utf-8')
    );
    for (const skillName of skills) {
      expect(pluginJson.skills).toContain(`./skills/llm-dev/${skillName}`);
    }
  });

  it('should preserve skill directory structure with references and scripts', async () => {
    // Create skill with full structure
    const skillDir = join(plugin1Dir, 'skills/prompt-engineering');
    await mkdir(join(skillDir, 'references'), { recursive: true });
    await mkdir(join(skillDir, 'scripts'), { recursive: true });

    await writeFile(join(skillDir, 'SKILL.md'), 'skill content');
    await writeFile(join(skillDir, 'references/templates.md'), 'templates');
    await writeFile(join(skillDir, 'scripts/optimize.py'), 'script');

    const config = {
      version: '1.0',
      plugins: [
        {
          name: 'llm-dev',
          source: plugin1Dir,
          skills: ['skills/prompt-engineering'],
          commands: [],
          agents: [],
          hooks: [],
          mcps: []
        }
      ]
    };

    const configPath = join(testDir, 'active-config.json');
    await writeFile(configPath, JSON.stringify(config, null, 2));

    execSync(`npx tsx src/cli.ts apply --config ${configPath} --output ${outputDir}`, {
      cwd: join(__dirname, '../..'),
      stdio: 'pipe'
    });

    // Verify complete structure preserved with namespace
    expect(existsSync(join(outputDir, 'skills/llm-dev/prompt-engineering/SKILL.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills/llm-dev/prompt-engineering/references/templates.md'))).toBe(true);
    expect(existsSync(join(outputDir, 'skills/llm-dev/prompt-engineering/scripts/optimize.py'))).toBe(true);
  });
});
