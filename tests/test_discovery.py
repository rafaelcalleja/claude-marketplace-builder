"""
Tests for component discovery functions.

Tests cover all discovery functions:
- discover_commands
- discover_agents
- discover_skills
- discover_hooks
- discover_mcps
"""

import json
from pathlib import Path
import pytest
from curator import (
    discover_commands,
    discover_agents,
    discover_skills,
    discover_hooks,
    discover_mcps
)


class TestCommandsDiscovery:
    """Test suite for discover_commands function."""

    def test_discover_commands_default_path(self, sample_complete_plugin):
        """Test discovering commands from default commands/ directory."""
        commands = discover_commands(sample_complete_plugin, {})

        assert len(commands) == 2
        assert "commands/cmd1.md" in commands
        assert "commands/cmd2.md" in commands

    def test_discover_commands_custom_path(self, tmp_path):
        """Test discovering commands from custom path specified in plugin.json."""
        plugin_dir = tmp_path / "plugin"
        plugin_dir.mkdir()

        # Create custom commands directory
        custom_dir = plugin_dir / "custom-commands"
        custom_dir.mkdir()
        (custom_dir / "test.md").write_text("# Test")

        plugin_json = {"commands": "./custom-commands/"}

        commands = discover_commands(plugin_dir, plugin_json)

        assert len(commands) == 1
        assert "custom-commands/test.md" in commands

    def test_discover_commands_no_directory(self, sample_minimal_plugin):
        """Test discovering commands when directory doesn't exist."""
        plugin_dir = sample_minimal_plugin
        # Remove commands directory
        (plugin_dir / "commands").rmdir()

        commands = discover_commands(plugin_dir, {})

        assert commands == []


class TestAgentsDiscovery:
    """Test suite for discover_agents function."""

    def test_discover_agents_default_path(self, sample_complete_plugin):
        """Test discovering agents from default agents/ directory."""
        agents = discover_agents(sample_complete_plugin, {})

        assert len(agents) == 1
        assert "agents/agent1.md" in agents

    def test_discover_agents_custom_path(self, tmp_path):
        """Test discovering agents from custom path."""
        plugin_dir = tmp_path / "plugin"
        plugin_dir.mkdir()

        custom_dir = plugin_dir / "my-agents"
        custom_dir.mkdir()
        (custom_dir / "agent.md").write_text("# Agent")

        plugin_json = {"agents": "./my-agents/"}

        agents = discover_agents(plugin_dir, plugin_json)

        assert len(agents) == 1
        assert "my-agents/agent.md" in agents


class TestSkillsDiscovery:
    """Test suite for discover_skills function."""

    def test_discover_skills_default_path(self, sample_complete_plugin):
        """Test discovering skills from default skills/ directory."""
        skills = discover_skills(sample_complete_plugin, {})

        assert len(skills) == 1
        assert "skills/skill1" in skills

    def test_discover_skills_custom_path(self, tmp_path):
        """Test discovering skills when explicitly defined in plugin.json."""
        plugin_dir = tmp_path / "plugin"
        plugin_dir.mkdir()

        plugin_json = {"skills": ["custom/skill1/", "custom/skill2/"]}

        skills = discover_skills(plugin_dir, plugin_json)

        assert len(skills) == 2
        # Note: discover_skills normalizes paths (removes trailing slash)
        assert "custom/skill1" in skills or "custom/skill1/" in skills
        assert "custom/skill2" in skills or "custom/skill2/" in skills


class TestHooksDiscovery:
    """Test suite for discover_hooks function."""

    def test_discover_hooks_from_hooks_json(self, sample_complete_plugin):
        """Test discovering hooks from hooks.json file."""
        hooks = discover_hooks(sample_complete_plugin, {})

        assert len(hooks) == 1
        assert hooks[0]["event"] == "SessionStart"
        assert "echo" in hooks[0]["command"]

    def test_discover_hooks_no_file(self, sample_minimal_plugin):
        """Test discovering hooks when no hooks file exists."""
        hooks = discover_hooks(sample_minimal_plugin, {})

        assert hooks == []

    def test_discover_hooks_malformed_json(self, tmp_path):
        """Test discovering hooks with malformed JSON."""
        plugin_dir = tmp_path / "plugin"
        plugin_dir.mkdir()

        hooks_dir = plugin_dir / "hooks"
        hooks_dir.mkdir()
        hooks_file = hooks_dir / "hooks.json"
        hooks_file.write_text("{ invalid json")

        hooks = discover_hooks(plugin_dir, {})

        # Should return empty list on JSON parse error
        assert hooks == []


class TestMcpsDiscovery:
    """Test suite for discover_mcps function."""

    def test_discover_mcps_from_mcp_json(self, sample_complete_plugin):
        """Test discovering MCP servers from .mcp.json file."""
        mcps = discover_mcps(sample_complete_plugin, {})

        assert len(mcps) == 1
        assert "server1" in mcps

    def test_discover_mcps_no_file(self, sample_minimal_plugin):
        """Test discovering MCPs when .mcp.json doesn't exist."""
        mcps = discover_mcps(sample_minimal_plugin, {})

        assert mcps == []

    def test_discover_mcps_malformed_json(self, tmp_path):
        """Test discovering MCPs with malformed JSON."""
        plugin_dir = tmp_path / "plugin"
        plugin_dir.mkdir()

        mcp_file = plugin_dir / ".mcp.json"
        mcp_file.write_text("{ invalid json")

        mcps = discover_mcps(plugin_dir, {})

        # Should return empty list on JSON parse error
        assert mcps == []
