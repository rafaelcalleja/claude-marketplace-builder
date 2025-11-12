#!/usr/bin/env python3
"""Plugin Curator - CLI tool for curating Claude Code plugins."""

from pathlib import Path
import json
import tempfile
import shutil
import subprocess
import typer
from simple_term_menu import TerminalMenu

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

def simple_multi_select(items, headers_info):
    """Simple multi-select with hierarchical selection."""
    import sys

    selected = set()

    while True:
        print("\n" * 50)  # "Clear" screen with newlines
        print("=" * 60)
        print("Plugin Component Selector")
        print("=" * 60)
        print("(Select plugin name for ALL, type name for all of type)")
        print()

        for i, (item, id_or_group) in enumerate(items):
            is_header = i in headers_info

            if is_header:
                # Check if it's selectable header (has group info)
                if isinstance(id_or_group, list) and len(id_or_group) > 0:
                    # Selectable header - check if all children selected
                    all_selected = all(idx in selected for idx in id_or_group)
                    mark = "[■]" if all_selected else "[□]"
                    print(f"{i:3}. {mark} {item}")
                else:
                    # Non-selectable separator
                    print(f"\n{item}")
            else:
                # Regular item
                mark = "[x]" if i in selected else "[ ]"
                print(f"{i:3}. {mark} {item}")

        print()
        print("-" * 60)
        print("Enter numbers to toggle (comma-separated)")
        print("Commands: 'done', 'quit', 'all', 'none'")
        print("-" * 60)

        try:
            choice = input("Choice: ").strip()

            if choice == 'quit':
                return []
            elif choice == 'done':
                # Return IDs of selected items (not headers)
                result = []
                for i in sorted(selected):
                    if i < len(items):
                        _, item_id = items[i]
                        if item_id and not isinstance(item_id, list):
                            result.append(item_id)
                return result
            elif choice == 'all':
                # Select all regular items
                for i, (_, id_or_group) in enumerate(items):
                    if i not in headers_info and id_or_group:
                        selected.add(i)
            elif choice == 'none':
                selected = set()
            else:
                # Parse numbers
                for num_str in choice.split(','):
                    try:
                        num = int(num_str.strip())
                        if 0 <= num < len(items):
                            _, id_or_group = items[num]

                            # Check if it's a header with group
                            if isinstance(id_or_group, list):
                                # Toggle all items in group
                                all_selected = all(idx in selected for idx in id_or_group)
                                if all_selected:
                                    # Deselect all
                                    for idx in id_or_group:
                                        selected.discard(idx)
                                else:
                                    # Select all
                                    for idx in id_or_group:
                                        selected.add(idx)
                            elif id_or_group:
                                # Regular item toggle
                                if num in selected:
                                    selected.remove(num)
                                else:
                                    selected.add(num)
                    except (ValueError, IndexError):
                        continue
        except (KeyboardInterrupt, EOFError):
            return []


def create_plugin_selector(registry: dict) -> list[str]:
    """Create a hierarchical multi-select menu for plugin components."""
    try:
        # Try terminal menu first
        from simple_term_menu import TerminalMenu
        return create_plugin_selector_tui(registry)
    except Exception:
        # Fallback to simple input-based selector
        return create_plugin_selector_simple(registry)


def create_plugin_selector_simple(registry: dict) -> list[str]:
    """Simple fallback selector with hierarchical selection."""
    items = []
    headers_info = set()  # Track which indices are headers
    current_idx = 0

    # Group items by plugin and type
    from collections import defaultdict
    grouped = defaultdict(lambda: defaultdict(list))

    for plugin in registry["plugins"]:
        plugin_name = plugin["name"]

        # Commands
        for cmd_path in plugin.get("commands", []):
            grouped[plugin_name]["command"].append({
                "name": Path(cmd_path).stem,
                "id": f"{plugin_name}:command:{cmd_path}"
            })

        # Agents
        for agent_path in plugin.get("agents", []):
            grouped[plugin_name]["agent"].append({
                "name": Path(agent_path).stem,
                "id": f"{plugin_name}:agent:{agent_path}"
            })

        # Skills
        for skill_path in plugin.get("skills", []):
            grouped[plugin_name]["skill"].append({
                "name": Path(skill_path).name,
                "id": f"{plugin_name}:skill:{skill_path}"
            })

        # Hooks
        for idx, hook in enumerate(plugin.get("hooks", [])):
            grouped[plugin_name]["hook"].append({
                "name": hook["event"],
                "id": f"{plugin_name}:hook:{hook['event']}:{idx}"
            })

        # MCPs
        for mcp_name in plugin.get("mcps", []):
            grouped[plugin_name]["mcp"].append({
                "name": mcp_name,
                "id": f"{plugin_name}:mcp:{mcp_name}"
            })

    # Build items list with hierarchical structure
    for plugin_name in sorted(grouped.keys()):
        plugin_start_idx = current_idx + 1  # Start after plugin header
        plugin_indices = []  # All item indices for this plugin

        # Plugin header (will be selectable with group)
        items.append((f"━━━ {plugin_name.upper()} ━━━", []))  # Placeholder, will update
        headers_info.add(current_idx)
        plugin_header_idx = current_idx
        current_idx += 1

        types = grouped[plugin_name]

        # Commands
        if "command" in types:
            type_indices = []
            items.append((f"  COMMANDS ({len(types['command'])})", []))  # Placeholder
            headers_info.add(current_idx)
            type_header_idx = current_idx
            current_idx += 1

            for item in sorted(types["command"], key=lambda x: x["name"]):
                items.append((f"    {item['name']}", item["id"]))
                type_indices.append(current_idx)
                plugin_indices.append(current_idx)
                current_idx += 1

            # Update type header with its children indices
            items[type_header_idx] = (items[type_header_idx][0], type_indices)

        # Agents
        if "agent" in types:
            type_indices = []
            items.append((f"  AGENTS ({len(types['agent'])})", []))  # Placeholder
            headers_info.add(current_idx)
            type_header_idx = current_idx
            current_idx += 1

            for item in sorted(types["agent"], key=lambda x: x["name"]):
                items.append((f"    {item['name']}", item["id"]))
                type_indices.append(current_idx)
                plugin_indices.append(current_idx)
                current_idx += 1

            # Update type header with its children indices
            items[type_header_idx] = (items[type_header_idx][0], type_indices)

        # Skills
        if "skill" in types:
            type_indices = []
            items.append((f"  SKILLS ({len(types['skill'])})", []))  # Placeholder
            headers_info.add(current_idx)
            type_header_idx = current_idx
            current_idx += 1

            for item in sorted(types["skill"], key=lambda x: x["name"]):
                items.append((f"    {item['name']}", item["id"]))
                type_indices.append(current_idx)
                plugin_indices.append(current_idx)
                current_idx += 1

            # Update type header with its children indices
            items[type_header_idx] = (items[type_header_idx][0], type_indices)

        # Hooks
        if "hook" in types:
            type_indices = []
            items.append((f"  HOOKS ({len(types['hook'])})", []))  # Placeholder
            headers_info.add(current_idx)
            type_header_idx = current_idx
            current_idx += 1

            for item in sorted(types["hook"], key=lambda x: x["name"]):
                items.append((f"    {item['name']}", item["id"]))
                type_indices.append(current_idx)
                plugin_indices.append(current_idx)
                current_idx += 1

            # Update type header with its children indices
            items[type_header_idx] = (items[type_header_idx][0], type_indices)

        # MCPs
        if "mcp" in types:
            type_indices = []
            items.append((f"  MCPs ({len(types['mcp'])})", []))  # Placeholder
            headers_info.add(current_idx)
            type_header_idx = current_idx
            current_idx += 1

            for item in sorted(types["mcp"], key=lambda x: x["name"]):
                items.append((f"    {item['name']}", item["id"]))
                type_indices.append(current_idx)
                plugin_indices.append(current_idx)
                current_idx += 1

            # Update type header with its children indices
            items[type_header_idx] = (items[type_header_idx][0], type_indices)

        # Update plugin header with ALL its children indices
        items[plugin_header_idx] = (items[plugin_header_idx][0], plugin_indices)

    return simple_multi_select(items, headers_info)


def create_plugin_selector_tui(registry: dict) -> list[str]:
    """Create TUI with simple-term-menu (original version)."""
    from simple_term_menu import TerminalMenu

    menu_entries = []
    id_mapping = []

    # Group items by plugin and type
    from collections import defaultdict
    grouped = defaultdict(lambda: defaultdict(list))

    for plugin in registry["plugins"]:
        plugin_name = plugin["name"]

        # Commands
        for cmd_path in plugin.get("commands", []):
            grouped[plugin_name]["command"].append({
                "name": Path(cmd_path).stem,
                "id": f"{plugin_name}:command:{cmd_path}"
            })

        # Agents
        for agent_path in plugin.get("agents", []):
            grouped[plugin_name]["agent"].append({
                "name": Path(agent_path).stem,
                "id": f"{plugin_name}:agent:{agent_path}"
            })

        # Skills
        for skill_path in plugin.get("skills", []):
            grouped[plugin_name]["skill"].append({
                "name": Path(skill_path).name,
                "id": f"{plugin_name}:skill:{skill_path}"
            })

        # Hooks
        for idx, hook in enumerate(plugin.get("hooks", [])):
            grouped[plugin_name]["hook"].append({
                "name": hook["event"],
                "id": f"{plugin_name}:hook:{hook['event']}:{idx}"
            })

        # MCPs
        for mcp_name in plugin.get("mcps", []):
            grouped[plugin_name]["mcp"].append({
                "name": mcp_name,
                "id": f"{plugin_name}:mcp:{mcp_name}"
            })

    # Build menu entries
    for plugin_name in sorted(grouped.keys()):
        # Plugin header (non-selectable)
        menu_entries.append(None)
        menu_entries.append(f"━━━ {plugin_name.upper()} ━━━")
        id_mapping.extend([None, None])

        types = grouped[plugin_name]

        # Commands
        if "command" in types:
            menu_entries.append(f"  COMMANDS ({len(types['command'])})")
            id_mapping.append(None)
            for item in sorted(types["command"], key=lambda x: x["name"]):
                menu_entries.append(f"    {item['name']}")
                id_mapping.append(item["id"])

        # Agents
        if "agent" in types:
            menu_entries.append(f"  AGENTS ({len(types['agent'])})")
            id_mapping.append(None)
            for item in sorted(types["agent"], key=lambda x: x["name"]):
                menu_entries.append(f"    {item['name']}")
                id_mapping.append(item["id"])

        # Skills
        if "skill" in types:
            menu_entries.append(f"  SKILLS ({len(types['skill'])})")
            id_mapping.append(None)
            for item in sorted(types["skill"], key=lambda x: x["name"]):
                menu_entries.append(f"    {item['name']}")
                id_mapping.append(item["id"])

        # Hooks
        if "hook" in types:
            menu_entries.append(f"  HOOKS ({len(types['hook'])})")
            id_mapping.append(None)
            for item in sorted(types["hook"], key=lambda x: x["name"]):
                menu_entries.append(f"    {item['name']}")
                id_mapping.append(item["id"])

        # MCPs
        if "mcp" in types:
            menu_entries.append(f"  MCPs ({len(types['mcp'])})")
            id_mapping.append(None)
            for item in sorted(types["mcp"], key=lambda x: x["name"]):
                menu_entries.append(f"    {item['name']}")
                id_mapping.append(item["id"])

    # Create terminal menu
    terminal_menu = TerminalMenu(
        menu_entries,
        multi_select=True,
        show_multi_select_hint=True,
        multi_select_cursor="[x] ",
        title="Plugin Component Selector\n[SPACE] Select  [ENTER] Confirm  [ESC] Cancel\n",
        skip_empty_entries=True,
        clear_screen=True,
    )

    # Show menu and get selected indices
    selected_indices = terminal_menu.show()

    if selected_indices is None:
        return []

    # Handle single selection (not a tuple)
    if not isinstance(selected_indices, tuple):
        selected_indices = (selected_indices,)

    # Map back to component IDs
    selected_ids = []
    for idx in selected_indices:
        if idx < len(id_mapping) and id_mapping[idx] is not None:
            selected_ids.append(id_mapping[idx])

    return selected_ids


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

    # Launch TUI and get selected components
    selected_ids = create_plugin_selector(registry)

    # Print selected IDs to stdout
    for comp_id in selected_ids:
        print(comp_id)


if __name__ == "__main__":
    app()
