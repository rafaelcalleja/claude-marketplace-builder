"""
Tests for TUI (Text User Interface) behavior.

Tests cover:
- flatten_components() function (data structure conversion)
- Component sorting (by plugin, type, name)
- Component ID generation
- Empty registry handling
- Output format validation
"""

import json
from pathlib import Path
import pytest
from curator import (
    flatten_components,
    load_registry,
    save_registry,
    select
)


class TestFlattenComponents:
    """Test suite for flatten_components function."""

    def test_flatten_components_structure(self, registry_fixture):
        """Test flatten_components creates correct data structure."""
        # Create registry with all component types
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": ["commands/cmd1.md", "commands/cmd2.md"],
                "agents": ["agents/agent1.md"],
                "skills": ["skills/skill1"],
                "hooks": [{"event": "SessionStart", "command": "echo test"}],
                "mcps": ["server1"]
            }]
        }
        save_registry(registry)

        # Flatten components
        items = flatten_components(registry)

        # Verify structure
        assert len(items) == 6  # 2 commands + 1 agent + 1 skill + 1 hook + 1 mcp

        # Verify each item has required fields
        for item in items:
            assert "plugin" in item
            assert "type" in item
            assert "name" in item
            assert "id" in item
            assert item["plugin"] == "test-plugin"

        # Verify types
        types = [item["type"] for item in items]
        assert types.count("command") == 2
        assert types.count("agent") == 1
        assert types.count("skill") == 1
        assert types.count("hook") == 1
        assert types.count("mcp") == 1

    def test_flatten_components_sorting(self, registry_fixture):
        """Test components are sorted by plugin, type, name."""
        # Create registry with multiple plugins
        registry = {
            "version": "1.0",
            "plugins": [
                {
                    "name": "plugin-b",
                    "source": "/tmp/b",
                    "commands": ["commands/zzz.md", "commands/aaa.md"],
                    "agents": [],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                },
                {
                    "name": "plugin-a",
                    "source": "/tmp/a",
                    "commands": ["commands/cmd.md"],
                    "agents": ["agents/agent.md"],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                }
            ]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Verify sorting: plugin-a comes first, then plugin-b
        assert items[0]["plugin"] == "plugin-a"
        assert items[0]["type"] == "agent"  # agents come before commands alphabetically

        assert items[1]["plugin"] == "plugin-a"
        assert items[1]["type"] == "command"

        assert items[2]["plugin"] == "plugin-b"
        assert items[2]["type"] == "command"
        # Note: name is extracted using Path.stem (filename without extension)
        assert items[2]["name"] == "aaa"  # aaa before zzz

        assert items[3]["plugin"] == "plugin-b"
        assert items[3]["type"] == "command"
        assert items[3]["name"] == "zzz"

    def test_flatten_components_ids(self, registry_fixture):
        """Test component ID generation."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": ["commands/cmd1.md"],
                "agents": ["agents/agent1.md"],
                "skills": ["skills/skill1"],
                "hooks": [{"event": "SessionStart", "command": "echo test"}],
                "mcps": ["server1"]
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Verify ID format
        ids = [item["id"] for item in items]

        # Find specific IDs
        command_ids = [id for id in ids if ":command:" in id]
        agent_ids = [id for id in ids if ":agent:" in id]
        skill_ids = [id for id in ids if ":skill:" in id]
        hook_ids = [id for id in ids if ":hook:" in id]
        mcp_ids = [id for id in ids if ":mcp:" in id]

        assert len(command_ids) == 1
        assert "test-plugin:command:commands/cmd1.md" in command_ids

        assert len(agent_ids) == 1
        assert "test-plugin:agent:agents/agent1.md" in agent_ids

        assert len(skill_ids) == 1
        assert "test-plugin:skill:skills/skill1" in skill_ids

        assert len(hook_ids) == 1
        assert "test-plugin:hook:SessionStart:0" in hook_ids

        assert len(mcp_ids) == 1
        assert "test-plugin:mcp:server1" in mcp_ids

    def test_flatten_components_empty_plugin(self, registry_fixture):
        """Test flatten_components with plugin that has no components."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "empty-plugin",
                "source": "/tmp/empty",
                "commands": [],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Should return empty list
        assert items == []

    def test_flatten_components_multiple_hooks(self, registry_fixture):
        """Test flatten_components with multiple hooks (index in ID)."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "hooks-plugin",
                "source": "/tmp/hooks",
                "commands": [],
                "agents": [],
                "skills": [],
                "hooks": [
                    {"event": "SessionStart", "command": "echo 1"},
                    {"event": "SessionStart", "command": "echo 2"},
                    {"event": "SessionEnd", "command": "echo 3"}
                ],
                "mcps": []
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Should have 3 hooks
        assert len(items) == 3

        # Verify IDs include index
        ids = [item["id"] for item in items]
        assert "hooks-plugin:hook:SessionStart:0" in ids
        assert "hooks-plugin:hook:SessionStart:1" in ids
        assert "hooks-plugin:hook:SessionEnd:2" in ids

    def test_flatten_components_hook_details(self, registry_fixture):
        """Test flatten_components includes hook command."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": [],
                "agents": [],
                "skills": [],
                "hooks": [{"event": "SessionStart", "command": "echo 'hook test'"}],
                "mcps": []
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Find hook item
        hook_item = [item for item in items if item["type"] == "hook"][0]

        # Verify hook has command field
        assert "command" in hook_item
        assert hook_item["command"] == "echo 'hook test'"
        assert hook_item["name"] == "SessionStart"

    def test_flatten_components_skill_path(self, registry_fixture):
        """Test flatten_components includes skill path."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": [],
                "agents": [],
                "skills": ["skills/my-skill"],
                "hooks": [],
                "mcps": []
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Find skill item
        skill_item = [item for item in items if item["type"] == "skill"][0]

        # Verify skill has path field
        assert "path" in skill_item
        assert skill_item["path"] == "skills/my-skill"
        # Note: name is extracted using Path.name (last path component)
        assert skill_item["name"] == "my-skill"


class TestSelectCommand:
    """Test suite for select command behavior."""

    def test_select_with_empty_registry(self, registry_fixture):
        """Test select command with empty registry shows error."""
        # Create empty registry
        registry = {"version": "1.0", "plugins": []}
        save_registry(registry)

        # Should raise Exit with error
        import typer
        with pytest.raises(typer.Exit):
            select()

    def test_select_with_populated_registry(self, registry_fixture, mocker):
        """Test select command with plugins launches TUI."""
        # Create registry with plugin
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": ["commands/cmd1.md"],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }
        save_registry(registry)

        # Mock CuratorApp to avoid actual TUI launch
        mock_app = mocker.patch('curator.CuratorApp')
        mock_app_instance = mocker.Mock()
        mock_app.return_value = mock_app_instance

        # Run select
        select()

        # Verify CuratorApp was created with flattened items
        mock_app.assert_called_once()

        # Get the items passed to CuratorApp
        call_args = mock_app.call_args
        items = call_args[0][0]  # First positional argument

        assert len(items) == 1
        assert items[0]["plugin"] == "test-plugin"
        assert items[0]["type"] == "command"

        # Verify app.run() was called
        mock_app_instance.run.assert_called_once()


class TestComponentDisplay:
    """Test suite for component display formatting."""

    def test_component_list_format(self, registry_fixture):
        """Test component display format matches expected checkbox format."""
        registry = {
            "version": "1.0",
            "plugins": [{
                "name": "my-plugin",
                "source": "/tmp/test",
                "commands": ["commands/test.md"],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Verify format: [plugin] type: name
        item = items[0]
        expected_label = f"[{item['plugin']}] {item['type']}: {item['name']}"
        # Note: name is extracted as stem (filename without extension)
        assert expected_label == "[my-plugin] command: test"

    def test_multiple_plugins_display(self, registry_fixture):
        """Test display with multiple plugins."""
        registry = {
            "version": "1.0",
            "plugins": [
                {
                    "name": "plugin-a",
                    "source": "/tmp/a",
                    "commands": ["cmd1.md"],
                    "agents": [],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                },
                {
                    "name": "plugin-b",
                    "source": "/tmp/b",
                    "commands": ["cmd2.md"],
                    "agents": [],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                }
            ]
        }
        save_registry(registry)

        items = flatten_components(registry)

        # Verify both plugins represented
        plugins = [item["plugin"] for item in items]
        assert "plugin-a" in plugins
        assert "plugin-b" in plugins

        # Verify display labels are unique
        labels = [f"[{item['plugin']}] {item['type']}: {item['name']}" for item in items]
        assert len(labels) == len(set(labels))  # All unique
