"""
Tests for registry operations (load_registry and save_registry).

Tests cover:
- Loading empty/non-existent registry
- Loading existing valid registry
- Saving registry
- Handling corrupted registry JSON
- Save/load roundtrip idempotency
"""

import json
from pathlib import Path
import pytest
from curator import load_registry, save_registry, REGISTRY_FILE


class TestRegistryOperations:
    """Test suite for registry load and save operations."""

    def test_load_empty_registry(self, registry_fixture):
        """
        Test loading registry when file does not exist.

        Should return empty structure with version 1.0 and empty plugins list.
        """
        # Registry file doesn't exist yet
        assert not REGISTRY_FILE.exists()

        # Load should return default structure
        registry = load_registry()

        assert registry["version"] == "1.0"
        assert registry["plugins"] == []
        assert isinstance(registry["plugins"], list)

    def test_load_existing_registry(self, registry_fixture):
        """
        Test loading registry from existing valid JSON file.
        """
        # Create a valid registry file
        test_registry = {
            "version": "1.0",
            "plugins": [{
                "name": "test-plugin",
                "source": "/tmp/test",
                "commands": ["cmd1.md"],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }
        REGISTRY_FILE.write_text(json.dumps(test_registry))

        # Load should return the saved content
        registry = load_registry()

        assert registry == test_registry
        assert len(registry["plugins"]) == 1
        assert registry["plugins"][0]["name"] == "test-plugin"

    def test_save_registry(self, registry_fixture):
        """
        Test saving registry to disk.
        """
        test_registry = {
            "version": "1.0",
            "plugins": [{
                "name": "saved-plugin",
                "source": "/tmp/saved",
                "commands": [],
                "agents": [],
                "skills": [],
                "hooks": [],
                "mcps": []
            }]
        }

        # Save registry
        save_registry(test_registry)

        # Verify file was created
        assert REGISTRY_FILE.exists()

        # Verify content is correct
        saved_content = json.loads(REGISTRY_FILE.read_text())
        assert saved_content == test_registry

    def test_load_corrupted_registry(self, registry_fixture):
        """
        Test loading registry with invalid JSON.

        Should create new empty registry and show warning.
        """
        # Create corrupted registry file
        REGISTRY_FILE.write_text("{ invalid json syntax")

        # Load should return default structure (fallback)
        registry = load_registry()

        assert registry["version"] == "1.0"
        assert registry["plugins"] == []

    def test_registry_save_load_roundtrip(self, registry_fixture):
        """
        Test idempotency: save then load should preserve data.
        """
        original_registry = {
            "version": "1.0",
            "plugins": [
                {
                    "name": "plugin1",
                    "source": "/tmp/p1",
                    "commands": ["a.md", "b.md"],
                    "agents": ["agent.md"],
                    "skills": ["skill1/"],
                    "hooks": [{"event": "SessionStart", "command": "echo hi"}],
                    "mcps": ["server1", "server2"]
                }
            ]
        }

        # Save
        save_registry(original_registry)

        # Load
        loaded_registry = load_registry()

        # Should be identical
        assert loaded_registry == original_registry
        assert loaded_registry["plugins"][0]["commands"] == ["a.md", "b.md"]
        assert loaded_registry["plugins"][0]["mcps"] == ["server1", "server2"]
