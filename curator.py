#!/usr/bin/env python3
"""Plugin Curator - CLI tool for curating Claude Code plugins."""

from pathlib import Path
import json
import tempfile
import shutil
import subprocess
import typer
from textual.app import App
from textual.widgets import Header, Footer, Static
from textual.reactive import reactive

REGISTRY_FILE = Path("registry.json")


def load_registry() -> dict:
    """Load registry or return empty structure."""
    if REGISTRY_FILE.exists():
        try:
            return json.loads(REGISTRY_FILE.read_text())
        except json.JSONDecodeError as e:
            print(f"⚠️  Warning: Invalid registry.json, creating new: {e}")
            return {"version": "1.0", "plugins": []}
    return {"version": "1.0", "plugins": []}


def save_registry(registry: dict):
    """Save registry to disk."""
    try:
        REGISTRY_FILE.write_text(json.dumps(registry, indent=2))
    except Exception as e:
        print(f"✖ Error saving registry: {e}")
        raise


# Component Discovery Functions

def discover_commands(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover command files."""
    commands_path = plugin_json.get("commands", "./commands/")

    # Handle array of specific files
    if isinstance(commands_path, list):
        return [str(Path(p).relative_to(plugin_root) if Path(p).is_absolute() else Path(p)) for p in commands_path]

    # Handle directory path
    commands_dir = (plugin_root / commands_path).resolve()
    if not commands_dir.exists():
        return []

    # Glob *.md files
    return [
        str(f.relative_to(plugin_root))
        for f in commands_dir.glob("*.md")
    ]


def discover_agents(plugin_root: Path, plugin_json: dict) -> list[str]:
    """Discover agent files (same logic as commands)."""
    agents_path = plugin_json.get("agents", "./agents/")

    if isinstance(agents_path, list):
        return [str(Path(p).relative_to(plugin_root) if Path(p).is_absolute() else Path(p)) for p in agents_path]

    agents_dir = (plugin_root / agents_path).resolve()
    if not agents_dir.exists():
        return []

    return [
        str(f.relative_to(plugin_root))
        for f in agents_dir.glob("*.md")
    ]


def discover_skills(plugin_root: Path, plugin_json: dict) -> list[str]:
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


def discover_hooks(plugin_root: Path, plugin_json: dict) -> list[dict]:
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

    try:
        # Parse hooks.json
        hooks_json = json.loads(hooks_file.read_text())
    except json.JSONDecodeError:
        return []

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


def discover_mcps(plugin_root: Path, plugin_json: dict) -> list[str]:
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

    try:
        # Parse and extract server names (keys)
        mcp_json = json.loads(mcp_file.read_text())
        return list(mcp_json.get("mcpServers", {}).keys())
    except json.JSONDecodeError:
        return []


# TUI Implementation

def flatten_components(registry: dict) -> list[dict]:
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

        elif event.key == "space":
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


# CLI Commands

app = typer.Typer()


def check_git_installed():
    """Check if git is installed."""
    try:
        subprocess.run(["git", "--version"], check=True, capture_output=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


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
            if not check_git_installed():
                typer.echo("✖ Git is not installed. Please install git to clone remote plugins.", err=True)
                raise typer.Exit(1)

            temp_dir = Path(tempfile.mkdtemp(prefix="curator-"))
            typer.echo(f"📥 Cloning plugin...")
            subprocess.run(["git", "clone", "--depth", "1", source, str(temp_dir)], check=True, capture_output=True)
            plugin_root = temp_dir
        else:
            plugin_root = Path(source).expanduser().resolve()

        # Load plugin.json
        plugin_json_path = plugin_root / ".claude-plugin" / "plugin.json"
        if plugin_json_path.exists():
            plugin_json = json.loads(plugin_json_path.read_text())
            plugin_name = plugin_json.get("name", plugin_root.name)
        else:
            typer.echo(f"⚠️  No plugin.json found, using directory name")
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
            "source": str(plugin_root.resolve()),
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

    except subprocess.CalledProcessError as e:
        typer.echo(f"✖ Failed to clone plugin: {e}", err=True)
        raise typer.Exit(1)
    except Exception as e:
        typer.echo(f"✖ Error: {e}", err=True)
        raise typer.Exit(1)
    finally:
        # Cleanup temp
        if temp_dir and temp_dir.exists():
            shutil.rmtree(temp_dir)


@app.command("add-marketplace")
def add_marketplace(source: str):
    """Add all plugins from marketplace."""
    temp_dir = None

    try:
        # Clone if URL
        if is_url(source):
            if not check_git_installed():
                typer.echo("✖ Git is not installed. Please install git to clone remote marketplaces.", err=True)
                raise typer.Exit(1)

            temp_dir = Path(tempfile.mkdtemp(prefix="curator-mp-"))
            typer.echo(f"📥 Cloning marketplace...")
            subprocess.run(["git", "clone", "--depth", "1", source, str(temp_dir)], check=True, capture_output=True)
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
            if not is_url(plugin_source):
                plugin_path = (marketplace_root / plugin_source).resolve()
                plugin_source = str(plugin_path)

            # Call add_plugin
            try:
                add_plugin(plugin_source)
            except typer.Exit:
                typer.echo(f"⚠️  Skipping failed plugin: {plugin_source}")
                continue

        typer.echo(f"✓ Marketplace indexed")

    except Exception as e:
        typer.echo(f"✖ Error: {e}", err=True)
        raise typer.Exit(1)
    finally:
        if temp_dir and temp_dir.exists():
            shutil.rmtree(temp_dir)


@app.command("select")
def select():
    """Launch TUI to select components."""
    registry = load_registry()

    if not registry["plugins"]:
        typer.echo("⚠️  Registry is empty")
        typer.echo("Run 'add-marketplace' or 'add-plugin' first")
        raise typer.Exit(1)

    # Flatten components
    items = flatten_components(registry)

    if not items:
        typer.echo("⚠️  No components found")
        raise typer.Exit(1)

    # Launch TUI
    curator_app = CuratorApp(items)
    curator_app.run()


if __name__ == "__main__":
    app()
