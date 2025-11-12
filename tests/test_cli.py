"""
Tests for CLI commands (add-plugin, add-marketplace, select).

Tests cover:
- add-plugin with local paths
- add-plugin with remote URLs (mocked)
- add-plugin with missing plugin.json
- add-marketplace operations
- select command behavior
- Error handling for invalid inputs
"""

import json
from pathlib import Path
import pytest
import typer
from curator import add_plugin, add_marketplace, select, load_registry, save_registry


class TestAddPluginCommand:
    """Test suite for add-plugin CLI command."""

    def test_add_plugin_local_path(self, sample_complete_plugin, registry_fixture):
        """Test adding a plugin from local path."""
        # Add plugin
        add_plugin(str(sample_complete_plugin))

        # Verify registry was updated
        registry = load_registry()

        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "complete-plugin"
        assert len(registry["plugins"][0]["commands"]) == 2
        assert len(registry["plugins"][0]["agents"]) == 1
        assert len(registry["plugins"][0]["skills"]) == 1
        assert len(registry["plugins"][0]["hooks"]) == 1
        assert len(registry["plugins"][0]["mcps"]) == 1

    def test_add_plugin_remote_url(self, mock_git_clone, tmp_path, registry_fixture, mocker):
        """Test adding a plugin from remote URL with mocked git clone."""
        # Setup: Create a fake cloned plugin in the temp directory
        fake_plugin_dir = tmp_path / "cloned-plugin"
        fake_plugin_dir.mkdir()

        # Create plugin.json in the "cloned" directory
        plugin_json_dir = fake_plugin_dir / ".claude-plugin"
        plugin_json_dir.mkdir()
        plugin_json = plugin_json_dir / "plugin.json"
        plugin_json.write_text(json.dumps({"name": "remote-plugin"}))

        # Mock tempfile.mkdtemp to return our fake directory
        mocker.patch('tempfile.mkdtemp', return_value=str(fake_plugin_dir))

        # Add plugin with URL
        add_plugin("https://github.com/user/remote-plugin.git")

        # Verify git clone was called (note: git is called twice - once for --version, once for clone)
        assert mock_git_clone.call_count >= 1
        # Verify the clone call specifically
        clone_calls = [call for call in mock_git_clone.call_args_list
                      if 'clone' in str(call)]
        assert len(clone_calls) == 1

        # Verify registry was updated
        registry = load_registry()
        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "remote-plugin"

    def test_add_plugin_no_plugin_json(self, sample_minimal_plugin, registry_fixture):
        """Test adding plugin without plugin.json (fallback to directory name)."""
        # Add plugin (no plugin.json exists)
        add_plugin(str(sample_minimal_plugin))

        # Verify registry uses directory name
        registry = load_registry()
        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "minimal-plugin"

    def test_add_plugin_invalid_path(self, registry_fixture):
        """Test adding plugin with non-existent path."""
        # Note: Current behavior doesn't validate path existence
        # It creates a plugin entry using the directory name as fallback
        add_plugin("/nonexistent/path/to/plugin")

        # Verify registry was updated with fallback name
        registry = load_registry()
        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "plugin"  # Uses last directory component

    def test_add_plugin_updates_existing(self, sample_complete_plugin, registry_fixture):
        """Test that adding same plugin twice updates the entry."""
        # Add plugin first time
        add_plugin(str(sample_complete_plugin))

        # Add same plugin again
        add_plugin(str(sample_complete_plugin))

        # Verify only one entry exists (updated, not duplicated)
        registry = load_registry()
        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "complete-plugin"


class TestAddMarketplaceCommand:
    """Test suite for add-marketplace CLI command."""

    def test_add_marketplace_local(self, tmp_path, sample_complete_plugin, sample_empty_plugin, registry_fixture):
        """Test adding marketplace from local path."""
        # Create marketplace structure
        marketplace_dir = tmp_path / "test-marketplace"
        marketplace_dir.mkdir()

        marketplace_json_dir = marketplace_dir / ".claude-plugin"
        marketplace_json_dir.mkdir()

        marketplace_json = marketplace_json_dir / "marketplace.json"
        marketplace_json.write_text(json.dumps({
            "name": "test-marketplace",
            "plugins": [
                {"name": "plugin1", "source": str(sample_complete_plugin)},
                {"name": "plugin2", "source": str(sample_empty_plugin)}
            ]
        }))

        # Add marketplace
        add_marketplace(str(marketplace_dir))

        # Verify both plugins were added
        registry = load_registry()
        assert len(registry["plugins"]) == 2
        plugin_names = [p["name"] for p in registry["plugins"]]
        assert "complete-plugin" in plugin_names
        assert "empty-plugin" in plugin_names

    def test_add_marketplace_with_invalid_plugin(self, tmp_path, sample_complete_plugin, registry_fixture):
        """Test marketplace with mix of valid and invalid plugins."""
        # Create marketplace with one valid, one invalid plugin
        marketplace_dir = tmp_path / "mixed-marketplace"
        marketplace_dir.mkdir()

        marketplace_json_dir = marketplace_dir / ".claude-plugin"
        marketplace_json_dir.mkdir()

        marketplace_json = marketplace_json_dir / "marketplace.json"
        marketplace_json.write_text(json.dumps({
            "name": "mixed-marketplace",
            "plugins": [
                {"name": "valid", "source": str(sample_complete_plugin)},
                {"name": "invalid", "source": "/nonexistent/plugin"}
            ]
        }))

        # Add marketplace
        add_marketplace(str(marketplace_dir))

        # Note: Current behavior doesn't validate path existence
        # Both plugins are added (invalid one gets fallback name from path)
        registry = load_registry()
        assert len(registry["plugins"]) == 2
        plugin_names = [p["name"] for p in registry["plugins"]]
        assert "complete-plugin" in plugin_names
        assert "plugin" in plugin_names  # Fallback name for invalid path


class TestSelectCommand:
    """Test suite for select CLI command."""

    def test_select_with_empty_registry(self, registry_fixture):
        """Test select command with empty registry."""
        # Should exit with error for empty registry
        with pytest.raises(typer.Exit):
            select()

    def test_select_with_populated_registry(self, sample_complete_plugin, registry_fixture, mocker):
        """Test select command with plugins in registry."""
        # Add a plugin first
        add_plugin(str(sample_complete_plugin))

        # Mock the CuratorApp to avoid TUI execution
        mock_app = mocker.patch('curator.CuratorApp')
        mock_app_instance = mocker.Mock()
        mock_app.return_value = mock_app_instance

        # Run select command
        select()

        # Verify CuratorApp was instantiated and run
        mock_app.assert_called_once()
        mock_app_instance.run.assert_called_once()
