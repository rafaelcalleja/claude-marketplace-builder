# Quickstart: Active Config Generation

**Feature**: 001-active-config-generation
**Audience**: Plugin Curator users
**Time to Complete**: 5 minutes

## What This Does

Generate a project-specific `active-config.json` file containing only the plugin components you select from your full `registry.json` catalog. This enables per-project plugin profiles without modifying the master catalog.

## Prerequisites

- Plugin Curator installed
- `registry.json` exists with indexed plugins (via `curator.py add-plugin` or `add-marketplace`)
- Node.js 18+ installed
- Terminal with TUI support

## Quick Start (3 Steps)

### Step 1: Index Plugins (One-Time Setup)

```bash
# Add individual plugin
./curator.py add-plugin /path/to/plugin

# OR add entire marketplace
./curator.py add-marketplace https://github.com/org/marketplace
```

**Result**: `registry.json` created with all discovered plugins and components.

---

### Step 2: Select Components

```bash
npm run select
```

**What Happens**:
1. TUI opens showing all plugins organized by type
2. Use arrow keys to navigate
3. Press SPACE to select/deselect items
4. Press TAB to switch between plugins
5. Press ENTER to confirm and generate config

**Example TUI**:
```
━━━ SUPERCLAUDE ━━━
  [ ] COMMANDS (2)
      [ ] analyze
      [x] build
  [x] AGENTS (1)
      [x] refactoring-expert
  [ ] SKILLS (2)
      [ ] sequential-thinking
      [ ] canvas-design
━━━ CLAUDEKIT-SKILLS ━━━
  [x] AGENTS (1)
      [x] deep-research-agent
```

**Result**: `active-config.json` created with only selected items.

---

### Step 3: Verify Output

```bash
cat active-config.json
```

**Expected Output**:
```json
{
  "version": "1.0",
  "plugins": [
    {
      "name": "superclaude",
      "source": "/home/user/.claude/plugins/superclaude",
      "commands": ["commands/build.md"],
      "agents": ["agents/refactoring-expert.md"],
      "skills": [],
      "hooks": [],
      "mcps": []
    },
    {
      "name": "claudekit-skills",
      "source": "/home/user/.claude/plugins/claudekit-skills",
      "commands": [],
      "agents": ["agents/deep-research-agent.md"],
      "skills": [],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

---

## Common Workflows

### Create Multiple Project Profiles

```bash
# Project A: Full stack development
cd ~/projects/fullstack-app
./curator.py add-marketplace ~/marketplaces/dev-plugins
npm run select
mv active-config.json configs/fullstack-profile.json

# Project B: Data science
cd ~/projects/ml-pipeline
./curator.py add-marketplace ~/marketplaces/ml-plugins
npm run select
mv active-config.json configs/ml-profile.json
```

---

### Update Existing Profile

```bash
# Re-run selector (overwrites previous selection)
npm run select

# active-config.json is updated with new selections
```

**Note**: `registry.json` is never modified - you can re-select as many times as needed.

---

### Share Profile with Team

```bash
# Commit active-config.json to version control
git add active-config.json
git commit -m "Add team plugin profile"
git push

# Team members can then use this profile
# (requires separate apply-config tool - not implemented yet)
```

---

## TUI Controls

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate items |
| `SPACE` | Toggle selection (individual item or group) |
| `TAB` | Switch to next plugin |
| `Shift+TAB` | Switch to previous plugin |
| `ENTER` | Confirm and generate active-config.json |
| `Q` / `Ctrl+C` | Quit without saving |

---

## Troubleshooting

### "Registry is empty" Error

**Problem**: `registry.json` doesn't exist or has no plugins

**Solution**:
```bash
# Add at least one plugin
./curator.py add-plugin /path/to/plugin

# OR add a marketplace
./curator.py add-marketplace https://github.com/org/marketplace
```

---

### TUI Doesn't Appear

**Problem**: Terminal doesn't support interactive TUI

**Solution**: Use fallback text selector (automatic):
```
Plugin Component Selector
==========================================================
(Select plugin name for ALL, type name for all of type)

  0. [ ] ━━━ SUPERCLAUDE ━━━
  1. [ ]   COMMANDS (2)
  2. [ ]     analyze
  3. [x]     build
...

Enter numbers to toggle (comma-separated)
Commands: 'done', 'quit', 'all', 'none'
Choice:
```

---

### active-config.json Not Created

**Problem**: Quit without confirming (pressed Q instead of ENTER)

**Solution**: Run `npm run select` again and press ENTER to confirm

---

### Registry Modified by Accident

**Problem**: Worried about losing master catalog

**Solution**: `registry.json` is **never modified** by the selector. It's read-only. You can verify:
```bash
# Check file modification time
ls -l registry.json

# Create backup if concerned
cp registry.json registry.backup.json
```

---

## File Locations

| File | Purpose | Modified By |
|------|---------|-------------|
| `registry.json` | Full plugin catalog | curator.py only (add-plugin/add-marketplace) |
| `active-config.json` | Project-specific config | npm run select |
| `.active-config.json.tmp` | Temporary write file | npm run select (deleted after success) |

---

## Next Steps

After generating `active-config.json`:

1. **Version control**: Commit to git for team sharing
2. **Apply config**: Use downstream tool to install selected components (future feature)
3. **Iterate**: Re-run selector anytime to update profile

---

## FAQ

**Q: Can I manually edit active-config.json?**

A: Yes, it's plain JSON. Just ensure it validates against `contracts/registry-schema.json`.

---

**Q: What if I select nothing and press ENTER?**

A: No file is written. The selector exits silently.

---

**Q: Can I have multiple active-config files?**

A: Yes, rename them after generation:
```bash
npm run select
mv active-config.json dev-profile.json

npm run select
mv active-config.json prod-profile.json
```

---

**Q: Does this install/activate plugins?**

A: No, this only generates a configuration file. A separate tool (not yet implemented) would read `active-config.json` and install the selected components.

---

**Q: What happens to plugins with no selected components?**

A: They're completely omitted from `active-config.json` to reduce file size.

---

## Advanced: Scripted Selection

For CI/CD or automated workflows, create a selection file:

```bash
# selections.txt
superclaude:command:build.md
superclaude:agent:refactoring-expert.md
claudekit-skills:agent:deep-research-agent.md
```

Then filter programmatically:
```typescript
import { filterRegistry } from './src/filter-registry';

const registry = JSON.parse(readFileSync('registry.json', 'utf-8'));
const selectedIds = new Set(
  readFileSync('selections.txt', 'utf-8').trim().split('\n')
);

const filtered = filterRegistry(registry, selectedIds);
writeFileSync('active-config.json', JSON.stringify(filtered, null, 2));
```

---

## Support

- **Documentation**: See `specs/001-active-config-generation/` for full specification
- **Issues**: Report bugs via project issue tracker
- **Schema**: Validate files against `contracts/registry-schema.json`
