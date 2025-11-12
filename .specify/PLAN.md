# Plugin Curator - Implementation Plan

**Version:** 1.0.0
**Estimated:** 4-5 hours
**Status:** Ready to implement

---

## Phase 1: Setup & Data Structures (30 min)

### Task 1.1: Project Setup

**Steps:**
```bash
cd plugin-curator
python -m venv venv
source venv/bin/activate
pip install typer textual
```

**Create:**
- `requirements.txt`
- `curator.py` (empty shell)

**Validation:**
```bash
python -c "import typer; import textual; print('OK')"
```

---

### Task 1.2: Registry Data Structures

**Code:**
```python
# curator.py
from pathlib import Path
import json

REGISTRY_FILE = Path("registry.json")

def load_registry() -> dict:
    """Load registry or return empty structure."""
    if REGISTRY_FILE.exists():
        return json.loads(REGISTRY_FILE.read_text())
    return {"version": "1.0", "plugins": []}

def save_registry(registry: dict):
    """Save registry to disk."""
    REGISTRY_FILE.write_text(json.dumps(registry, indent=2))
```

**Validation:**
```python
reg = load_registry()
assert reg["version"] == "1.0"
save_registry(reg)
assert REGISTRY_FILE.exists()
```

---

## Phase 2: Component Discovery (2 hours)

### Task 2.1: Path Resolution Logic

**Code:**
```python
def resolve_component_paths(plugin_root: Path, plugin_json: dict) -> dict:
    """Resolve paths with fallback to defaults."""
    return {
        "commands": plugin_json.get("commands", "./commands/"),
        "agents": plugin_json.get("agents", "./agents/"),
        "skills": plugin_json.get("skills"),  # No default, scan later
        "hooks": plugin_json.get("hooks"),     # No default, search later
        "mcps": plugin_json.get("mcpServers")  # No default, search later
    }
```

---

### Task 2.2: Commands Discovery

**Code:**
```python
from pathlib import Path
from typing import List

def discover_commands(plugin_root: Path, plugin_json: dict) -> List[str]:
    """Discover command files."""
    commands_path = plugin_json.get("commands", "./commands/")

    # Handle array of specific files
    if isinstance(commands_path, list):
        return [str(Path(p).relative_to(plugin_root)) for p in commands_path]

    # Handle directory path
    commands_dir = (plugin_root / commands_path).resolve()
    if not commands_dir.exists():
        return []

    # Glob *.md files
    return [
        str(f.relative_to(plugin_root))
        for f in commands_dir.glob("*.md")
    ]
```

**Validation:**
```python
# Test with default
result = discover_commands(Path("../plugins/test"), {})
assert "commands/test.md" in result

# Test with custom path
result = discover_commands(Path("../plugins/test"), {"commands": "./custom/"})
assert "custom/test.md" in result
```

---

### Task 2.3: Agents Discovery

**Code:**
```python
def discover_agents(plugin_root: Path, plugin_json: dict) -> List[str]:
    """Discover agent files (same logic as commands)."""
    agents_path = plugin_json.get("agents", "./agents/")

    if isinstance(agents_path, list):
        return [str(Path(p).relative_to(plugin_root)) for p in agents_path]

    agents_dir = (plugin_root / agents_path).resolve()
    if not agents_dir.exists():
        return []

    return [
        str(f.relative_to(plugin_root))
        for f in agents_dir.glob("*.md")
    ]
```

---

### Task 2.4: Skills Discovery

**Code:**
```python
def discover_skills(plugin_root: Path, plugin_json: dict) -> List[str]:
    """Discover skill folders (containing SKILL.md)."""
    skills_paths = plugin_json.get("skills")

    # If explicitly defined in plugin.json
    if skills_paths:
        return [str(Path(p)) for p in skills_paths]

    # Default: scan skills/ directory
    skills_dir = plugin_root / "skills"
    if not skills_dir.exists():
        return []

    # Find folders with SKILL.md
    skill_folders = []
    for skill_md in skills_dir.glob("*/SKILL.md"):
        folder = skill_md.parent
        skill_folders.append(str(folder.relative_to(plugin_root)))

    return skill_folders
```

---

### Task 2.5: Hooks Discovery

**Code:**
```python
def discover_hooks(plugin_root: Path, plugin_json: dict) -> List[dict]:
    """Discover hooks from hooks.json or settings.json."""
    hooks_path = plugin_json.get("hooks")

    # Try plugin.json path first
    if hooks_path:
        hooks_file = (plugin_root / hooks_path).resolve()
    else:
        # Fallback: search for hooks.json or settings.json
        hooks_file = None
        for candidate in ["hooks/hooks.json", "settings.json"]:
            candidate_path = plugin_root / candidate
            if candidate_path.exists():
                hooks_file = candidate_path
                break

    if not hooks_file or not hooks_file.exists():
        return []

    # Parse hooks.json
    hooks_json = json.loads(hooks_file.read_text())

    # Flatten: event -> command pairs
    result = []
    for event, matchers in hooks_json.get("hooks", {}).items():
        for matcher_obj in matchers:
            for hook_obj in matcher_obj.get("hooks", []):
                if hook_obj.get("type") == "command":
                    result.append({
                        "event": event,
                        "command": hook_obj["command"]
                    })

    return result
```

---

### Task 2.6: MCPs Discovery

**Code:**
```python
def discover_mcps(plugin_root: Path, plugin_json: dict) -> List[str]:
    """Discover MCP server names from .mcp.json."""
    mcp_path = plugin_json.get("mcpServers")

    # Try plugin.json path first
    if mcp_path:
        mcp_file = (plugin_root / mcp_path).resolve()
    else:
        # Default: .mcp.json in root
        mcp_file = plugin_root / ".mcp.json"

    if not mcp_file.exists():
        return []

    # Parse and extract server names (keys)
    mcp_json = json.loads(mcp_file.read_text())
    return list(mcp_json.get("mcpServers", {}).keys())
```

---

## Phase 3: CLI Commands (1 hour)

### Task 3.1: add-plugin Command

**Code:**
```python
import typer
import tempfile
import shutil
import subprocess

app = typer.Typer()

def is_url(source: str) -> bool:
    """Check if source is URL."""
    return source.startswith("http://") or source.startswith("https://") or source.endswith(".git")

@app.command("add-plugin")
def add_plugin(source: str):
    """Add plugin from URL or local path."""
    temp_dir = None

    try:
        # Clone if URL
        if is_url(source):
            temp_dir = Path(tempfile.mkdtemp(prefix="curator-"))
            typer.echo(f"📥 Cloning plugin...")
            subprocess.run(["git", "clone", "--depth", "1", source, str(temp_dir)], check=True)
            plugin_root = temp_dir
        else:
            plugin_root = Path(source).expanduser().resolve()

        # Load plugin.json
        plugin_json_path = plugin_root / ".claude-plugin" / "plugin.json"
        if plugin_json_path.exists():
            plugin_json = json.loads(plugin_json_path.read_text())
            plugin_name = plugin_json.get("name", plugin_root.name)
        else:
            typer.echo(f"⚠️ No plugin.json found, using directory name")
            plugin_json = {}
            plugin_name = plugin_root.name

        # Discover all components
        commands = discover_commands(plugin_root, plugin_json)
        agents = discover_agents(plugin_root, plugin_json)
        skills = discover_skills(plugin_root, plugin_json)
        hooks = discover_hooks(plugin_root, plugin_json)
        mcps = discover_mcps(plugin_root, plugin_json)

        # Build plugin entry
        plugin_entry = {
            "name": plugin_name,
            "source": source,
            "commands": commands,
            "agents": agents,
            "skills": skills,
            "hooks": hooks,
            "mcps": mcps
        }

        # Update registry
        registry = load_registry()

        # Remove old entry if exists
        registry["plugins"] = [
            p for p in registry["plugins"]
            if p["name"] != plugin_name
        ]

        # Add new entry
        registry["plugins"].append(plugin_entry)

        # Save
        save_registry(registry)

        # Output
        typer.echo(f"✓ Indexed {plugin_name}")
        typer.echo(f"  - {len(commands)} commands")
        typer.echo(f"  - {len(agents)} agents")
        typer.echo(f"  - {len(skills)} skills")
        typer.echo(f"  - {len(hooks)} hooks")
        typer.echo(f"  - {len(mcps)} MCPs")

    finally:
        # Cleanup temp
        if temp_dir and temp_dir.exists():
            shutil.rmtree(temp_dir)
```

---

### Task 3.2: add-marketplace Command

**Code:**
```python
@app.command("add-marketplace")
def add_marketplace(source: str):
    """Add all plugins from marketplace."""
    temp_dir = None

    try:
        # Clone if URL
        if is_url(source):
            temp_dir = Path(tempfile.mkdtemp(prefix="curator-mp-"))
            typer.echo(f"📥 Cloning marketplace...")
            subprocess.run(["git", "clone", "--depth", "1", source, str(temp_dir)], check=True)
            marketplace_root = temp_dir
        else:
            marketplace_root = Path(source).expanduser().resolve()
            if marketplace_root.is_file():
                marketplace_root = marketplace_root.parent

        # Read marketplace.json
        marketplace_file = marketplace_root / ".claude-plugin" / "marketplace.json"
        marketplace_json = json.loads(marketplace_file.read_text())

        typer.echo(f"📦 Processing marketplace...")

        # Add each plugin
        for entry in marketplace_json.get("plugins", []):
            plugin_source = entry.get("source")
            if not plugin_source:
                continue

            # Resolve relative path
            plugin_path = (marketplace_file.parent / plugin_source).resolve()

            # Call add_plugin
            add_plugin(str(plugin_path))

        typer.echo(f"✓ Marketplace indexed")

    finally:
        if temp_dir and temp_dir.exists():
            shutil.rmtree(temp_dir)
```

---

### Task 3.3: select Command (stub)

**Code:**
```python
@app.command("select")
def select():
    """Launch TUI to select components."""
    registry = load_registry()

    if not registry["plugins"]:
        typer.echo("⚠️ Registry is empty")
        typer.echo("Run 'add-marketplace' or 'add-plugin' first")
        raise typer.Exit(1)

    # TODO: Launch TUI (Phase 4)
    typer.echo("TUI not implemented yet")

if __name__ == "__main__":
    app()
```

---

## Phase 4: TUI Implementation (1-2 hours)

### Task 4.1: Flatten Components for Display

**Code:**
```python
def flatten_components(registry: dict) -> List[dict]:
    """Flatten all components into selectable items."""
    items = []

    for plugin in registry["plugins"]:
        plugin_name = plugin["name"]

        # Commands
        for cmd_path in plugin.get("commands", []):
            items.append({
                "plugin": plugin_name,
                "type": "command",
                "name": Path(cmd_path).stem,
                "path": cmd_path,
                "id": f"{plugin_name}:command:{cmd_path}"
            })

        # Agents
        for agent_path in plugin.get("agents", []):
            items.append({
                "plugin": plugin_name,
                "type": "agent",
                "name": Path(agent_path).stem,
                "path": agent_path,
                "id": f"{plugin_name}:agent:{agent_path}"
            })

        # Skills
        for skill_path in plugin.get("skills", []):
            items.append({
                "plugin": plugin_name,
                "type": "skill",
                "name": Path(skill_path).name,
                "path": skill_path,
                "id": f"{plugin_name}:skill:{skill_path}"
            })

        # Hooks
        for idx, hook in enumerate(plugin.get("hooks", [])):
            items.append({
                "plugin": plugin_name,
                "type": "hook",
                "name": hook["event"],
                "command": hook["command"],
                "id": f"{plugin_name}:hook:{hook['event']}:{idx}"
            })

        # MCPs
        for mcp_name in plugin.get("mcps", []):
            items.append({
                "plugin": plugin_name,
                "type": "mcp",
                "name": mcp_name,
                "id": f"{plugin_name}:mcp:{mcp_name}"
            })

    # Sort by plugin, type, name
    items.sort(key=lambda x: (x["plugin"], x["type"], x["name"]))

    return items
```

---

### Task 4.2: Textual TUI

**Code:**
```python
from textual.app import App
from textual.widgets import Header, Footer, Static
from textual.reactive import reactive

class ComponentList(Static):
    """Flat list with checkboxes."""

    cursor = reactive(0)

    def __init__(self, items):
        super().__init__()
        self.items = items
        self.selected = set()

    def on_mount(self):
        self.refresh_display()

    def refresh_display(self):
        lines = []
        for i, item in enumerate(self.items):
            pointer = "→ " if i == self.cursor else "  "
            checkbox = "[x]" if i in self.selected else "[ ]"
            label = f"[{item['plugin']}] {item['type']}: {item['name']}"
            lines.append(f"{pointer}{checkbox} {label}")

        self.update("\n".join(lines))

    def on_key(self, event):
        if event.key in ("up", "k"):
            self.cursor = (self.cursor - 1) % len(self.items)
            self.refresh_display()

        elif event.key in ("down", "j"):
            self.cursor = (self.cursor + 1) % len(self.items)
            self.refresh_display()

        elif event.key == " ":
            if self.cursor in self.selected:
                self.selected.remove(self.cursor)
            else:
                self.selected.add(self.cursor)
            self.refresh_display()

        elif event.key == "enter":
            # Print selected IDs to stdout
            for idx in sorted(self.selected):
                print(self.items[idx]["id"])
            self.app.exit()

        elif event.key in ("q", "escape"):
            self.app.exit()

class CuratorApp(App):
    """Plugin Curator TUI."""

    def __init__(self, items):
        super().__init__()
        self.items = items

    def compose(self):
        yield Header()
        yield ComponentList(self.items)
        yield Footer()
```

---

### Task 4.3: Wire TUI into select Command

**Code:**
```python
@app.command("select")
def select():
    """Launch TUI to select components."""
    registry = load_registry()

    if not registry["plugins"]:
        typer.echo("⚠️ Registry is empty")
        typer.echo("Run 'add-marketplace' or 'add-plugin' first")
        raise typer.Exit(1)

    # Flatten components
    items = flatten_components(registry)

    if not items:
        typer.echo("⚠️ No components found")
        raise typer.Exit(1)

    # Launch TUI
    app = CuratorApp(items)
    app.run()
```

---

## Phase 5: Testing & Polish (30 min)

### Task 5.1: Integration Test

**Test script:**
```bash
#!/bin/bash
set -e

cd plugin-curator

# Clean slate
rm -f registry.json

# Test add-plugin (local)
python curator.py add-plugin ../plugins/superclaude-framework
test -f registry.json || exit 1

# Verify
count=$(python -c "import json; print(len(json.load(open('registry.json'))['plugins']))")
echo "✓ Plugins: $count"

# Test select (manual)
python curator.py select
# User tests navigation manually

echo "✓ All tests passed"
```

---

### Task 5.2: Error Handling

**Add:**
- Try/except in git clone
- Check if git exists
- Handle invalid JSON
- Handle missing files gracefully

---

### Task 5.3: Requirements File

**requirements.txt:**
```txt
typer>=0.9.0
textual>=0.47.0
```

---

## Implementation Checklist

### Phase 1: Setup ✅
- [ ] Create venv
- [ ] Install dependencies
- [ ] Create registry save/load functions

### Phase 2: Discovery ✅
- [ ] Path resolution (plugin.json → defaults)
- [ ] Commands discovery
- [ ] Agents discovery
- [ ] Skills discovery
- [ ] Hooks discovery (flatten)
- [ ] MCPs discovery

### Phase 3: CLI ✅
- [ ] add-plugin (local + remote)
- [ ] add-marketplace (local + remote)
- [ ] select (stub)

### Phase 4: TUI ✅
- [ ] Flatten components
- [ ] Textual widget (navigation + checkboxes)
- [ ] Wire into select command

### Phase 5: Testing ✅
- [ ] Integration test
- [ ] Error handling
- [ ] Manual TUI test

---

## Success Criteria

1. ✅ `add-plugin` works for local and remote
2. ✅ `add-marketplace` works for local and remote
3. ✅ registry.json contains all components
4. ✅ Respects plugin.json paths, fallbacks to defaults
5. ✅ TUI displays flat list
6. ✅ Navigation works (↑↓ j/k Space Enter q)
7. ✅ Selected IDs print to stdout
8. ✅ Code < 250 lines

---

## Estimated Time

| Phase | Time |
|-------|------|
| Setup | 30 min |
| Discovery | 2 hours |
| CLI | 1 hour |
| TUI | 1-2 hours |
| Testing | 30 min |
| **Total** | **5-6 hours** |
