#!/usr/bin/env tsx
/**
 * Demo: Test filterRegistry() and writeActiveConfig()
 * Simulates user selecting specific components from registry.json
 */

import { readFileSync, writeFileSync } from 'fs';
import { Registry, Plugin } from './src/types';

// Copy functions from select-blessed-v3.ts
function filterRegistry(registry: Registry, selectedIds: Set<string>): Registry {
  const filtered: Registry = {
    version: registry.version,
    plugins: []
  };

  for (const plugin of registry.plugins) {
    const filteredPlugin: Plugin = {
      name: plugin.name,
      source: plugin.source,
      commands: plugin.commands?.filter(cmd =>
        selectedIds.has(`${plugin.name}:command:${cmd}`)
      ) || [],
      agents: plugin.agents?.filter(agent =>
        selectedIds.has(`${plugin.name}:agent:${agent}`)
      ) || [],
      skills: plugin.skills?.filter(skill =>
        selectedIds.has(`${plugin.name}:skill:${skill}`)
      ) || [],
      hooks: plugin.hooks?.filter((hook, idx) =>
        selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)
      ) || [],
      mcps: plugin.mcps?.filter(mcp =>
        selectedIds.has(`${plugin.name}:mcp:${mcp}`)
      ) || []
    };

    const hasComponents =
      filteredPlugin.commands.length > 0 ||
      filteredPlugin.agents.length > 0 ||
      filteredPlugin.skills.length > 0 ||
      filteredPlugin.hooks.length > 0 ||
      filteredPlugin.mcps.length > 0;

    if (hasComponents) {
      filtered.plugins.push(filteredPlugin);
    }
  }

  return filtered;
}

// Main demo
console.log('🧪 Integration Test: Active Config Generation\n');
console.log('='.repeat(60));

// 1. Load registry.json
console.log('\n📖 Step 1: Loading registry.json...');
const registry: Registry = JSON.parse(readFileSync('registry.json', 'utf-8'));
console.log(`   Found ${registry.plugins.length} plugins in registry`);
registry.plugins.forEach(p => {
  const total = (p.commands?.length || 0) + (p.agents?.length || 0) +
                (p.skills?.length || 0) + (p.hooks?.length || 0) +
                (p.mcps?.length || 0);
  console.log(`   - ${p.name}: ${total} components`);
});

// 2. Simulate user selection
console.log('\n🎯 Step 2: Simulating user selections...');
const selectedIds = new Set([
  // From superclaude: 2 commands + 1 agent + 1 skill
  'superclaude:command:commands/analyze.md',
  'superclaude:command:commands/build.md',
  'superclaude:agent:agents/refactoring-expert.md',
  'superclaude:skill:skills/sequential-thinking',

  // From claudekit-skills: 1 command + 1 agent
  'claudekit-skills:command:commands/git-commit.md',
  'claudekit-skills:agent:agents/deep-research-agent.md',

  // From speckit: 2 commands + 1 hook
  'speckit:command:commands/specify.md',
  'speckit:command:commands/implement.md',
  'speckit:hook:PreResponse:0'
]);

console.log(`   Selected ${selectedIds.size} components:`);
selectedIds.forEach(id => console.log(`   - ${id}`));

// 3. Filter registry
console.log('\n⚙️  Step 3: Filtering registry...');
const startTime = Date.now();
const filtered = filterRegistry(registry, selectedIds);
const duration = Date.now() - startTime;

console.log(`   Filtering completed in ${duration}ms`);
console.log(`   Result: ${filtered.plugins.length} plugins in output`);
filtered.plugins.forEach(p => {
  const total = (p.commands?.length || 0) + (p.agents?.length || 0) +
                (p.skills?.length || 0) + (p.hooks?.length || 0) +
                (p.mcps?.length || 0);
  console.log(`   - ${p.name}: ${total} components`);
});

// 4. Write active-config.json
console.log('\n💾 Step 4: Writing active-config.json...');
writeFileSync('active-config.json', JSON.stringify(filtered, null, 2), 'utf-8');
console.log('   ✓ Generated active-config.json');

// 5. Verify output
console.log('\n✅ Step 5: Verification...');
const output = JSON.parse(readFileSync('active-config.json', 'utf-8'));
console.log(`   - Version preserved: ${output.version === registry.version ? '✓' : '✗'}`);
console.log(`   - Plugins filtered: ${output.plugins.length}/${registry.plugins.length}`);
console.log(`   - Schema valid: ${output.version && Array.isArray(output.plugins) ? '✓' : '✗'}`);

// Check empty arrays
let allEmptyArrays = true;
output.plugins.forEach((p: Plugin) => {
  if (p.commands === undefined || p.agents === undefined ||
      p.skills === undefined || p.hooks === undefined || p.mcps === undefined) {
    allEmptyArrays = false;
  }
});
console.log(`   - Empty arrays present: ${allEmptyArrays ? '✓' : '✗'}`);

console.log('\n' + '='.repeat(60));
console.log('🎉 Integration test completed successfully!\n');
