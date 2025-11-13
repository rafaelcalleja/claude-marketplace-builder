# Plan: Comando `apply` - Integración con Claude Code

**Fecha**: 2025-11-13
**Branch sugerida**: `003-apply-command`
**Prioridad**: P0 (Completa la funcionalidad core)
**Esfuerzo estimado**: 2-3 horas

---

## 🔍 Descubrimiento: El Gap Funcional

### Estado Actual

El flujo de curator está **incompleto**:

```
1. curator add-marketplace <url>
   ↓
2. registry.json creado ✅
   ↓
3. curator select (TUI)
   ↓
4. active-config.json generado ✅
   ↓
5. ??? ❌ FALTA ESTE PASO
   ↓
6. Claude Code usa los componentes
```

**Problema**: `active-config.json` no significa nada para Claude Code.

---

## 🏗️ Arquitectura Real de Claude Code

### Descubrimiento del Sistema de Plugins

**Ubicación**: `~/.claude/plugins/`

```
~/.claude/plugins/
├── config.json                        # Configuración básica
├── installed_plugins.json             # Tracking de plugins instalados
├── known_marketplaces.json            # Marketplaces registrados
└── marketplaces/
    ├── awesome-claude-code-plugins/   ← Marketplace completo
    │   └── plugins/
    │       ├── finance-tracker/
    │       │   ├── .claude-plugin/
    │       │   │   └── plugin.json   ← Manifest REQUERIDO
    │       │   └── agents/
    │       └── unit-test-generator/
    │           ├── .claude-plugin/plugin.json
    │           └── commands/
    ├── superclaude/                   ← Plugin individual
    │   ├── .claude-plugin/plugin.json
    │   ├── commands/
    │   └── agents/
    └── curated/                       ← NUEVO: Plugin virtual (propuesta)
        ├── .claude-plugin/plugin.json
        ├── commands/
        ├── agents/
        └── skills/
```

### Principios de Funcionamiento

1. **Autodiscovery**: Claude Code escanea `~/.claude/plugins/marketplaces/`
2. **Manifest obligatorio**: Cada plugin DEBE tener `.claude-plugin/plugin.json`
3. **Carga automática**: Al detectar el manifest, carga todos los componentes
4. **Sin selección granular**: No hay forma nativa de cargar "solo algunos componentes"

### Estructura del plugin.json

```json
{
  "name": "plugin-name",
  "version": "1.0.0",
  "description": "Plugin description",
  "author": {
    "name": "Author Name"
  },
  "commands": ["./commands"],      // Opcional: array o string
  "agents": ["./agents"],          // Opcional: array o string
  "skills": ["./skills"],          // Opcional: array o string
  "hooks": "./hooks/hooks.json",   // Opcional: path a hooks.json
  "mcps": ".mcp.json"              // Opcional: path a MCP config
}
```

---

## 💡 Solución Propuesta: Plugin Virtual "Curated"

### Concepto

Crear un **plugin sintético** en `~/.claude/plugins/marketplaces/curated/` que contenga ÚNICAMENTE los componentes seleccionados mediante curator.

### Ventajas

| Aspecto | Ventaja |
|---------|---------|
| **Compatibilidad** | 100% nativo con Claude Code, sin hacks |
| **Automático** | Claude Code detecta sin configuración adicional |
| **Flexible** | Symlinks (vivos) o copias (estáticas) |
| **Actualizable** | Con symlinks, cambios upstream se reflejan automáticamente |
| **Limpio** | Plugin aislado, no contamina estructura de otros plugins |
| **Rastreable** | Todos los componentes en un directorio conocido |

### Alternativas Evaluadas (Descartadas)

❌ **Copiar a ~/.claude/commands/ directamente**
- Problema: Mezcla componentes sin organización
- No hay tracking de origen de componentes
- Conflictos de nombres posibles

❌ **Modificar installed_plugins.json**
- Problema: Formato interno de Claude Code no documentado
- Puede romperse con actualizaciones de Claude Code
- No está diseñado para componentes individuales

❌ **Generar un plugin por componente**
- Problema: Demasiados plugins pequeños (>100 con curación granular)
- Dificulta management y navegación
- Overhead de manifests

---

## 🚀 Diseño del Comando `apply`

### Sintaxis

```bash
# Uso básico
curator apply

# Con opciones
curator apply --config custom-config.json
curator apply --output ~/.claude/plugins/marketplaces/my-curated
curator apply --copy  # Copiar en lugar de symlink

# Dry-run (preview)
curator apply --dry-run
```

### Opciones del Comando

```typescript
interface ApplyOptions {
  /** Path to active-config.json (default: ./active-config.json) */
  configPath?: string;

  /** Output directory for curated plugin (default: ~/.claude/plugins/marketplaces/curated) */
  outputDir?: string;

  /** Use copies instead of symlinks (default: false = symlinks) */
  useCopy?: boolean;

  /** Dry-run: show what would happen without executing (default: false) */
  dryRun?: boolean;

  /** Plugin name in manifest (default: 'curated') */
  pluginName?: string;
}
```

### Flujo de Ejecución

```
1. Load active-config.json
   ↓
2. Validate paths exist
   ↓
3. Create directory structure
   ├── ~/.claude/plugins/marketplaces/curated/
   │   ├── .claude-plugin/
   │   ├── commands/
   │   ├── agents/
   │   ├── skills/
   │   └── hooks/
   ↓
4. Generate .claude-plugin/plugin.json
   ↓
5. For each selected component:
   ├── Commands: symlink/copy to commands/
   ├── Agents: symlink/copy to agents/
   ├── Skills: symlink/copy directory to skills/
   └── Hooks: merge into hooks/hooks.json
   ↓
6. Report summary
   ↓
7. Claude Code auto-detects ✅
```

---

## 📝 Especificación Técnica

### Archivo: `src/commands/apply.ts`

```typescript
import { symlink, mkdir, writeFile, copyFile, readdir } from 'fs/promises';
import { join, dirname, basename, resolve } from 'path';
import { existsSync } from 'fs';
import { homedir } from 'os';
import { loadRegistry } from '../lib/registry';
import { Hook } from '../lib/types';
import chalk from 'chalk';

export interface ApplyOptions {
  configPath?: string;
  outputDir?: string;
  useCopy?: boolean;
  dryRun?: boolean;
  pluginName?: string;
}

/**
 * Apply selected components from active-config.json to Claude Code
 * Creates a virtual "curated" plugin with symlinks/copies of selected components
 */
export async function applyConfig(options: ApplyOptions = {}): Promise<void> {
  const configPath = options.configPath || './active-config.json';
  const claudePluginsDir = join(homedir(), '.claude/plugins/marketplaces');
  const pluginName = options.pluginName || 'curated';
  const curatedDir = options.outputDir || join(claudePluginsDir, pluginName);
  const useCopy = options.useCopy || false;
  const dryRun = options.dryRun || false;

  console.log(chalk.blue(`\n📦 Applying curated configuration...\n`));

  if (dryRun) {
    console.log(chalk.yellow('🔍 DRY-RUN MODE: No changes will be made\n'));
  }

  // 1. Load and validate active-config.json
  console.log(`Reading config: ${configPath}`);
  const config = await loadRegistry(configPath);

  if (!config.plugins || config.plugins.length === 0) {
    throw new Error('No plugins found in active-config.json. Run "curator select" first.');
  }

  // 2. Create directory structure
  console.log(`\nCreating plugin structure in: ${curatedDir}\n`);

  const directories = [
    join(curatedDir, '.claude-plugin'),
    join(curatedDir, 'commands'),
    join(curatedDir, 'agents'),
    join(curatedDir, 'skills'),
    join(curatedDir, 'hooks')
  ];

  if (!dryRun) {
    for (const dir of directories) {
      await mkdir(dir, { recursive: true });
    }
  }

  // 3. Generate plugin.json manifest
  const manifest = {
    name: pluginName,
    version: '1.0.0',
    description: 'Curated plugin components selected via Plugin Curator',
    author: {
      name: 'Plugin Curator'
    },
    commands: ['./commands'],
    agents: ['./agents'],
    skills: ['./skills'],
    hooks: './hooks/hooks.json'
  };

  const manifestPath = join(curatedDir, '.claude-plugin/plugin.json');
  console.log(`📄 Generating manifest: ${manifestPath}\n`);

  if (!dryRun) {
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  }

  // 4. Process each plugin's components
  let stats = {
    commands: 0,
    agents: 0,
    skills: 0,
    hooks: 0,
    mcps: 0
  };

  const allHooks: Hook[] = [];

  for (const plugin of config.plugins) {
    console.log(chalk.cyan(`\n📁 Processing plugin: ${plugin.name}`));

    // Process commands
    if (plugin.commands && plugin.commands.length > 0) {
      for (const cmd of plugin.commands) {
        const sourcePath = join(plugin.source, cmd);
        const destPath = join(curatedDir, 'commands', `${plugin.name}-${basename(cmd)}`);

        await linkOrCopy(sourcePath, destPath, useCopy, dryRun);
        stats.commands++;
        console.log(`  ✓ Command: ${basename(cmd)}`);
      }
    }

    // Process agents
    if (plugin.agents && plugin.agents.length > 0) {
      for (const agent of plugin.agents) {
        const sourcePath = join(plugin.source, agent);
        const destPath = join(curatedDir, 'agents', `${plugin.name}-${basename(agent)}`);

        await linkOrCopy(sourcePath, destPath, useCopy, dryRun);
        stats.agents++;
        console.log(`  ✓ Agent: ${basename(agent)}`);
      }
    }

    // Process skills (directories)
    if (plugin.skills && plugin.skills.length > 0) {
      for (const skill of plugin.skills) {
        const sourcePath = join(plugin.source, skill);
        const destPath = join(curatedDir, 'skills', `${plugin.name}-${basename(skill)}`);

        await linkOrCopy(sourcePath, destPath, useCopy, dryRun);
        stats.skills++;
        console.log(`  ✓ Skill: ${basename(skill)}`);
      }
    }

    // Collect hooks for merging
    if (plugin.hooks && plugin.hooks.length > 0) {
      allHooks.push(...plugin.hooks);
      stats.hooks += plugin.hooks.length;
    }
  }

  // 5. Merge all hooks into single hooks.json
  if (allHooks.length > 0) {
    const hooksConfig = mergeHooks(allHooks);
    const hooksPath = join(curatedDir, 'hooks/hooks.json');

    console.log(chalk.cyan(`\n🔗 Merging ${allHooks.length} hooks into: hooks/hooks.json`));

    if (!dryRun) {
      await writeFile(hooksPath, JSON.stringify(hooksConfig, null, 2));
    }
  }

  // 6. Print summary
  console.log(chalk.green(`\n✓ Applied curated configuration successfully!\n`));
  console.log(chalk.bold('Summary:'));
  console.log(`  Commands: ${stats.commands}`);
  console.log(`  Agents:   ${stats.agents}`);
  console.log(`  Skills:   ${stats.skills}`);
  console.log(`  Hooks:    ${stats.hooks}`);
  console.log(`\n📍 Plugin location: ${curatedDir}`);
  console.log(`\n${chalk.green('✓')} Claude Code will auto-detect the '${pluginName}' plugin on next launch`);

  if (dryRun) {
    console.log(chalk.yellow('\n⚠️  DRY-RUN: No actual changes were made'));
  }
}

/**
 * Create symlink or copy file/directory
 */
async function linkOrCopy(
  source: string,
  dest: string,
  useCopy: boolean,
  dryRun: boolean
): Promise<void> {
  if (dryRun) {
    return; // Skip actual operation
  }

  if (!existsSync(source)) {
    throw new Error(`Source does not exist: ${source}`);
  }

  // Remove existing destination if it exists
  if (existsSync(dest)) {
    const { rm } = await import('fs/promises');
    await rm(dest, { recursive: true, force: true });
  }

  if (useCopy) {
    // Copy file or directory
    const { cp } = await import('fs/promises');
    await cp(source, dest, { recursive: true });
  } else {
    // Create symlink
    await symlink(resolve(source), dest);
  }
}

/**
 * Merge hooks from multiple plugins into single hooks.json structure
 */
function mergeHooks(hooks: Hook[]): { hooks: Record<string, any[]> } {
  const merged: Record<string, any[]> = {};

  for (const hook of hooks) {
    const event = hook.event;

    if (!merged[event]) {
      merged[event] = [];
    }

    // Add hook in Claude Code's expected format
    merged[event].push({
      type: 'command',
      matchers: [{ type: 'always' }],
      hooks: [{ command: hook.command }]
    });
  }

  return { hooks: merged };
}
```

### Integración en CLI: `src/cli.ts`

```typescript
import { applyConfig } from './commands/apply';

// ...

function registerApplyCommand(program: Command): void {
  program
    .command('apply')
    .description('Apply selected components to Claude Code as a curated plugin')
    .option('-c, --config <path>', 'Path to active-config.json', './active-config.json')
    .option('-o, --output <dir>', 'Output directory for curated plugin')
    .option('--copy', 'Copy files instead of symlinking (default: symlink)')
    .option('--dry-run', 'Preview changes without executing')
    .option('--name <name>', 'Plugin name in manifest (default: curated)')
    .action(async (options: {
      config?: string;
      output?: string;
      copy?: boolean;
      dryRun?: boolean;
      name?: string;
    }) => {
      try {
        await applyConfig({
          configPath: options.config,
          outputDir: options.output,
          useCopy: options.copy || false,
          dryRun: options.dryRun || false,
          pluginName: options.name
        });
        process.exit(0);
      } catch (error) {
        handleError(error);
      }
    });
}

// In main():
registerApplyCommand(program);
```

---

## 🧪 Plan de Testing

### Unit Tests: `tests/unit/apply.test.ts`

```typescript
describe('applyConfig', () => {
  it('should create curated plugin directory structure', async () => {
    // Test directory creation
  });

  it('should generate valid plugin.json manifest', async () => {
    // Test manifest generation
  });

  it('should symlink commands correctly', async () => {
    // Test command symlinking
  });

  it('should copy files when --copy flag used', async () => {
    // Test copy mode
  });

  it('should merge hooks from multiple plugins', async () => {
    // Test hook merging
  });

  it('should handle dry-run without modifying filesystem', async () => {
    // Test dry-run mode
  });

  it('should throw error if active-config.json missing', async () => {
    // Test error handling
  });

  it('should handle source paths that do not exist', async () => {
    // Test validation
  });
});
```

### Integration Tests: `tests/integration/apply.test.ts`

```typescript
describe('apply command integration', () => {
  it('should apply full workflow: add-plugin → select → apply', async () => {
    // 1. Add plugin
    // 2. Create active-config.json
    // 3. Run apply
    // 4. Verify curated plugin structure
    // 5. Verify manifest
    // 6. Verify components linked
  });

  it('should work with multiple plugins in active-config', async () => {
    // Test multi-plugin application
  });

  it('should handle skill directories correctly', async () => {
    // Test skill directory symlinking
  });

  it('should create valid hooks.json from merged hooks', async () => {
    // Test hooks merging output
  });
});
```

### Manual Testing Checklist

- [ ] Run `curator apply` with default options
- [ ] Verify `~/.claude/plugins/marketplaces/curated/` created
- [ ] Check `.claude-plugin/plugin.json` is valid JSON
- [ ] Verify symlinks point to correct source files
- [ ] Test with `--copy` flag, verify files copied
- [ ] Test with `--dry-run`, verify no changes made
- [ ] Restart Claude Code, verify plugin detected
- [ ] Test commands from curated plugin work
- [ ] Test agents from curated plugin work
- [ ] Verify hooks execute correctly

---

## 🎯 Implementation Tasks

### Sprint: T1 - Apply Command (Prioridad P0)

```
T1.1 [2h] Create src/commands/apply.ts with core logic
  - Directory structure creation
  - Manifest generation
  - Component linking (symlink/copy)
  - Hook merging
  - Error handling

T1.2 [0.5h] Integrate apply command into CLI
  - Register command in src/cli.ts
  - Add options parsing
  - Add help text

T1.3 [1h] Write unit tests
  - Test directory creation
  - Test manifest generation
  - Test linking logic
  - Test hook merging
  - Test error cases

T1.4 [0.5h] Write integration tests
  - Full workflow test
  - Multi-plugin test
  - Edge cases

T1.5 [0.5h] Manual testing & validation
  - Run against real plugins
  - Verify Claude Code detection
  - Test all component types

T1.6 [0.5h] Documentation
  - Update README.md with apply command
  - Add examples
  - Document workflow
```

**Total effort**: ~5 horas (conservador con testing exhaustivo)

---

## 📊 Success Criteria

### Acceptance Criteria

- [ ] `curator apply` creates valid plugin structure
- [ ] Generated `.claude-plugin/plugin.json` is valid
- [ ] Components are correctly symlinked/copied
- [ ] Hooks are merged into single valid `hooks.json`
- [ ] Claude Code auto-detects the curated plugin
- [ ] Commands from curated plugin are executable
- [ ] Agents from curated plugin are usable
- [ ] All tests pass (unit + integration)
- [ ] Documentation is complete and accurate

### Performance Criteria

- [ ] Applies 100 components in < 5 seconds
- [ ] Symlink mode is near-instant (no file copying)
- [ ] No memory issues with large configs

### User Experience Criteria

- [ ] Clear progress messages during apply
- [ ] Informative error messages
- [ ] Dry-run shows preview accurately
- [ ] Help text is clear and complete

---

## 🚀 Workflow Completo (End-to-End)

```bash
# 1. Indexar marketplace de Anthropic
curator add-marketplace https://github.com/anthropics/claude-code
# Output: ✓ Indexed 9 plugins

# 2. Seleccionar componentes deseados (TUI)
curator select
# Interactive UI:
# - Navigate with arrows
# - Select with Space
# - Confirm with Enter
# Output: ✓ Saved to active-config.json

# 3. NUEVO: Aplicar a Claude Code
curator apply
# Output:
# 📦 Applying curated configuration...
# 📁 Processing plugin: pr-review-toolkit
#   ✓ Command: review-pr.md
#   ✓ Agent: code-reviewer.md
#   ...
# ✓ Applied curated configuration successfully!
# Summary:
#   Commands: 8
#   Agents:   13
#   Skills:   1
#   Hooks:    3
# 📍 Plugin location: ~/.claude/plugins/marketplaces/curated
# ✓ Claude Code will auto-detect the 'curated' plugin on next launch

# 4. Restart Claude Code
# Claude Code detecta automáticamente el plugin "curated"

# 5. Usar componentes
/review-pr 123        # Comando disponible ✅
/agents               # code-reviewer aparece en lista ✅
```

---

## 🔄 Flujo de Actualización

```bash
# Cambiar selección
curator select  # Modificar componentes seleccionados

# Re-aplicar
curator apply   # Actualiza plugin curated

# Claude Code detecta cambios automáticamente
# (o reiniciar para recargar)
```

---

## 🎨 Output Examples

### Successful Apply

```
📦 Applying curated configuration...

Reading config: ./active-config.json
Creating plugin structure in: /home/user/.claude/plugins/marketplaces/curated

📄 Generating manifest: .claude-plugin/plugin.json

📁 Processing plugin: pr-review-toolkit
  ✓ Command: review-pr.md
  ✓ Agent: code-reviewer.md
  ✓ Agent: code-simplifier.md

📁 Processing plugin: commit-commands
  ✓ Command: commit.md
  ✓ Command: commit-push-pr.md

🔗 Merging 3 hooks into: hooks/hooks.json

✓ Applied curated configuration successfully!

Summary:
  Commands: 8
  Agents:   13
  Skills:   1
  Hooks:    3

📍 Plugin location: /home/user/.claude/plugins/marketplaces/curated

✓ Claude Code will auto-detect the 'curated' plugin on next launch
```

### Dry-Run Mode

```
📦 Applying curated configuration...

🔍 DRY-RUN MODE: No changes will be made

Reading config: ./active-config.json
Creating plugin structure in: /home/user/.claude/plugins/marketplaces/curated

📄 Generating manifest: .claude-plugin/plugin.json

📁 Processing plugin: pr-review-toolkit
  ✓ Command: review-pr.md (would symlink)
  ✓ Agent: code-reviewer.md (would symlink)

...

✓ Applied curated configuration successfully!

Summary:
  Commands: 8
  Agents:   13
  Skills:   1
  Hooks:    3

⚠️  DRY-RUN: No actual changes were made
```

---

## 🐛 Error Handling

```typescript
// Error cases to handle:

// 1. active-config.json missing
throw new Error('Config file not found: ./active-config.json');

// 2. active-config.json is empty
throw new Error('No plugins in config. Run "curator select" first.');

// 3. Source path doesn't exist
throw new Error(`Source not found: ${sourcePath}`);

// 4. Permission denied
throw new Error(`Permission denied: ${curatedDir}`);

// 5. Invalid plugin.json
throw new Error('Invalid plugin.json format');
```

---

## 📚 Referencias

- **Claude Code Plugin Docs**: https://code.claude.com/docs/en/plugins-reference
- **Plugin Structure**: `~/.claude/plugins/marketplaces/`
- **Manifest Schema**: `.claude-plugin/plugin.json`
- **Hooks Format**: `hooks/hooks.json`

---

## 🎯 Next Steps After Implementation

1. **Update README.md** con nuevo workflow completo
2. **Create examples/** con active-config.json samples
3. **Add uninstall command** (`curator unapply`) para remover plugin curated
4. **Add update command** (`curator update`) para actualizar componentes
5. **Consider plugin naming** (permitir múltiples curated plugins con nombres distintos)

---

**Status**: ✅ **READY FOR IMPLEMENTATION**

**Estimated Total Time**: 5 horas (incluyendo testing exhaustivo)

**Next Action**: Crear branch `003-apply-command` y comenzar T1.1