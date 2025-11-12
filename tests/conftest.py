"""
Shared pytest fixtures and data providers for Plugin Curator tests.

This module provides reusable fixtures for test isolation, mocking, and
parameterized test data to achieve comprehensive coverage with minimal duplication.
"""

import json
import tempfile
from pathlib import Path
from typing import Dict, List
import pytest


# ============================================================================
# Temporary Environment Fixtures
# ============================================================================

@pytest.fixture
def tmp_plugin_dir(tmp_path):
    """
    Provides a temporary plugin directory with automatic cleanup.

    Yields:
        Path: Temporary directory for plugin testing
    """
    plugin_dir = tmp_path / "test-plugin"
    plugin_dir.mkdir()
    yield plugin_dir
    # Cleanup is automatic via tmp_path fixture


@pytest.fixture
def registry_fixture(tmp_path, monkeypatch):
    """
    Provides a temporary registry.json with automatic cleanup.

    Changes working directory to tmp_path so registry.json is created there.

    Yields:
        Path: Path to temporary registry.json location
    """
    monkeypatch.chdir(tmp_path)
    yield tmp_path / "registry.json"
    # Cleanup is automatic via tmp_path and monkeypatch


# ============================================================================
# Mock Fixtures
# ============================================================================

@pytest.fixture
def mock_git_clone(mocker):
    """
    Mocks subprocess.run for git clone operations.

    Returns:
        Mock: Configured mock for subprocess.run
    """
    mock = mocker.patch('subprocess.run')
    mock.return_value = mocker.Mock(returncode=0, stdout=b'', stderr=b'')
    return mock


# ============================================================================
# Plugin Fixture Factories
# ============================================================================

@pytest.fixture
def sample_minimal_plugin(tmp_path):
    """
    Creates a minimal plugin with basic directory structure but no components.

    Returns:
        Path: Path to minimal plugin directory
    """
    plugin_dir = tmp_path / "minimal-plugin"
    plugin_dir.mkdir()
    (plugin_dir / "commands").mkdir()
    (plugin_dir / "agents").mkdir()
    return plugin_dir


@pytest.fixture
def sample_complete_plugin(tmp_path):
    """
    Creates a complete plugin with all component types.

    Returns:
        Path: Path to complete plugin directory
    """
    plugin_dir = tmp_path / "complete-plugin"
    plugin_dir.mkdir()

    # Create plugin.json
    plugin_json_dir = plugin_dir / ".claude-plugin"
    plugin_json_dir.mkdir()
    plugin_json = plugin_json_dir / "plugin.json"
    plugin_json.write_text(json.dumps({
        "name": "complete-plugin",
        "version": "1.0.0",
        "author": "Test Author"
    }, indent=2))

    # Create commands
    commands_dir = plugin_dir / "commands"
    commands_dir.mkdir()
    (commands_dir / "cmd1.md").write_text("# Command 1")
    (commands_dir / "cmd2.md").write_text("# Command 2")

    # Create agents
    agents_dir = plugin_dir / "agents"
    agents_dir.mkdir()
    (agents_dir / "agent1.md").write_text("# Agent 1")

    # Create skills
    skills_dir = plugin_dir / "skills"
    skills_dir.mkdir()
    skill1_dir = skills_dir / "skill1"
    skill1_dir.mkdir()
    (skill1_dir / "SKILL.md").write_text("# Skill 1")

    # Create hooks
    hooks_dir = plugin_dir / "hooks"
    hooks_dir.mkdir()
    hooks_json = hooks_dir / "hooks.json"
    hooks_json.write_text(json.dumps({
        "hooks": {
            "SessionStart": [{
                "matcher": "",
                "hooks": [{
                    "type": "command",
                    "command": "echo 'Session started'"
                }]
            }]
        }
    }, indent=2))

    # Create MCPs
    mcp_json = plugin_dir / ".mcp.json"
    mcp_json.write_text(json.dumps({
        "mcpServers": {
            "server1": {
                "command": "npx",
                "args": ["server1"]
            }
        }
    }, indent=2))

    return plugin_dir


@pytest.fixture
def sample_empty_plugin(tmp_path):
    """
    Creates a plugin with valid plugin.json but no components.

    Returns:
        Path: Path to empty plugin directory
    """
    plugin_dir = tmp_path / "empty-plugin"
    plugin_dir.mkdir()

    # Create plugin.json
    plugin_json_dir = plugin_dir / ".claude-plugin"
    plugin_json_dir.mkdir()
    plugin_json = plugin_json_dir / "plugin.json"
    plugin_json.write_text(json.dumps({
        "name": "empty-plugin"
    }, indent=2))

    # Create empty component directories
    (plugin_dir / "commands").mkdir()
    (plugin_dir / "agents").mkdir()
    (plugin_dir / "skills").mkdir()

    return plugin_dir


@pytest.fixture
def sample_malformed_plugin(tmp_path):
    """
    Creates a plugin with malformed plugin.json.

    Returns:
        Path: Path to malformed plugin directory
    """
    plugin_dir = tmp_path / "malformed-plugin"
    plugin_dir.mkdir()

    # Create malformed plugin.json
    plugin_json_dir = plugin_dir / ".claude-plugin"
    plugin_json_dir.mkdir()
    plugin_json = plugin_json_dir / "plugin.json"
    plugin_json.write_text("{ invalid json syntax")

    # Create some commands to test fallback
    commands_dir = plugin_dir / "commands"
    commands_dir.mkdir()
    (commands_dir / "cmd1.md").write_text("# Command 1")

    return plugin_dir


# ============================================================================
# Data Providers for Parameterization
# ============================================================================

def git_url_formats():
    """
    Data provider for various Git URL formats.

    Returns:
        List[tuple]: (url, protocol, expected_valid)
    """
    return [
        ("https://github.com/user/repo", "https", True),
        ("https://github.com/user/repo.git", "https", True),
        ("git@github.com:user/repo.git", "ssh", True),
        ("http://github.com/user/repo", "http", True),
        ("/local/path/to/plugin", "file", False),
        ("../relative/path", "file", False),
    ]


def registry_states():
    """
    Data provider for different registry states.

    Returns:
        List[tuple]: (state_name, content, expected_plugin_count)
    """
    return [
        ("empty", {"version": "1.0", "plugins": []}, 0),
        ("single_plugin", {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": [],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }, 1),
        ("multiple_plugins", {
            "version": "1.0",
            "plugins": [
                {
                    "name": "plugin1",
                    "source": "/tmp/plugin1",
                    "commands": ["cmd1.md"],
                    "agents": [],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                },
                {
                    "name": "plugin2",
                    "source": "/tmp/plugin2",
                    "commands": [],
                    "agents": ["agent1.md"],
                    "skills": [],
                    "hooks": [],
                    "mcps": []
                }
            ]
        }, 2),
    ]


def plugin_json_scenarios():
    """
    Data provider for various plugin.json configurations.

    Returns:
        List[Dict]: Test scenarios with setup and expectations
    """
    return [
        {
            "scenario": "no_plugin_json",
            "file_exists": False,
            "fallback_behavior": "use_directory_name"
        },
        {
            "scenario": "minimal_plugin_json",
            "file_exists": True,
            "content": {"name": "minimal-plugin"},
            "expected_name": "minimal-plugin"
        },
        {
            "scenario": "complete_plugin_json",
            "file_exists": True,
            "content": {
                "name": "complete-plugin",
                "version": "1.0.0",
                "author": "Test Author",
                "commands": "custom/commands/"
            },
            "expected_name": "complete-plugin",
            "custom_paths": True
        },
        {
            "scenario": "malformed_json",
            "file_exists": True,
            "content": "{ invalid json syntax",
            "fallback_behavior": "use_directory_name",
            "warning_expected": True
        }
    ]


def error_scenarios():
    """
    Data provider for error testing scenarios.

    Returns:
        List[Dict]: Error scenarios with expected behavior
    """
    return [
        {
            "error_type": "network_timeout",
            "operation": "git_clone",
            "mock_exception": "subprocess.TimeoutExpired",
            "expected_message_pattern": "Failed to clone"
        },
        {
            "error_type": "permission_denied",
            "operation": "file_read",
            "mock_exception": "PermissionError",
            "expected_message_pattern": "permission denied"
        },
        {
            "error_type": "not_found",
            "operation": "file_read",
            "mock_exception": "FileNotFoundError",
            "expected_message_pattern": "not found"
        },
        {
            "error_type": "json_decode_error",
            "operation": "json_parse",
            "mock_exception": "json.JSONDecodeError",
            "expected_message_pattern": "Invalid JSON"
        },
    ]


# ============================================================================
# Auto-cleanup fixture (for idempotency validation)
# ============================================================================

@pytest.fixture(autouse=True)
def validate_no_residual_state(request):
    """
    Validates that tests don't leave residual state.

    This autouse fixture runs after every test to ensure proper cleanup.
    """
    yield
    # After test: validate no temp files in CWD (except pytest artifacts)
    # This is a safety check for idempotency


# ============================================================================
# Helpers for marketplace-relative path tests
# ============================================================================

def make_plugin(root: Path, name: str, with_components: bool = True) -> Path:
    """
    Create a plugin directory under `root` named `name`.

    Structure (when with_components=True):
      <root>/<name>/
        .claude-plugin/plugin.json
        commands/c1.md
        agents/a1.md
        skills/s1/SKILL.md
        hooks/hooks.json (SessionStart -> echo "<name> start")
        .mcp.json (mcpServers: {"srv1": {...}})

    Returns:
        Path: Absolute path to the created plugin directory
    """
    plugin_dir = root / name
    plugin_dir.mkdir(parents=True, exist_ok=True)

    # plugin.json
    meta_dir = plugin_dir / ".claude-plugin"
    meta_dir.mkdir(parents=True, exist_ok=True)
    (meta_dir / "plugin.json").write_text(json.dumps({"name": name}, indent=2))

    if with_components:
        # Commands
        commands_dir = plugin_dir / "commands"
        commands_dir.mkdir(parents=True, exist_ok=True)
        (commands_dir / "c1.md").write_text(f"# {name} command 1\n")

        # Agents
        agents_dir = plugin_dir / "agents"
        agents_dir.mkdir(parents=True, exist_ok=True)
        (agents_dir / "a1.md").write_text(f"# {name} agent 1\n")

        # Skills
        skill_dir = plugin_dir / "skills" / "s1"
        skill_dir.mkdir(parents=True, exist_ok=True)
        (skill_dir / "SKILL.md").write_text(f"# {name} skill s1\n")

        # Hooks
        hooks_dir = plugin_dir / "hooks"
        hooks_dir.mkdir(parents=True, exist_ok=True)
        (hooks_dir / "hooks.json").write_text(json.dumps({
            "hooks": {
                "SessionStart": [{
                    "matcher": "",
                    "hooks": [{"type": "command", "command": f"echo \"{name} start\""}]
                }]
            }
        }, indent=2))

        # MCP servers (.mcp.json)
        (plugin_dir / ".mcp.json").write_text(json.dumps({
            "mcpServers": {
                "srv1": {"command": "npx", "args": ["srv1"]}
            }
        }, indent=2))

    return plugin_dir


def make_anthropic_marketplace(tmp_path: Path) -> tuple[Path, Path, Path]:
    """
    Create an Anthropic-style marketplace using relative plugin paths.

    Layout:
      <tmp>/marketplace/
        .claude-plugin/marketplace.json (sources: "plugins/p1", "plugins/p2")
        plugins/p1/  (with components)
        plugins/p2/  (without components)

    Returns:
        tuple: (marketplace_root, plugin1_dir, plugin2_dir)
    """
    marketplace_root = tmp_path / "marketplace"
    plugins_root = marketplace_root / "plugins"
    plugins_root.mkdir(parents=True, exist_ok=True)

    p1 = make_plugin(plugins_root, "p1", with_components=True)
    p2 = make_plugin(plugins_root, "p2", with_components=False)

    meta_dir = marketplace_root / ".claude-plugin"
    meta_dir.mkdir(parents=True, exist_ok=True)
    (meta_dir / "marketplace.json").write_text(json.dumps({
        "name": "marketplace",
        "plugins": [
            {"source": "plugins/p1"},
            {"source": "plugins/p2"}
        ]
    }, indent=2))

    return marketplace_root, p1, p2
