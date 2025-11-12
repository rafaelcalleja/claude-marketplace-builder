"""
Regression tests for marketplace path resolution using RELATIVE sources.

These tests are MUTANTS: they fail if add_marketplace() resolves plugin
sources relative to marketplace_file.parent (i.e., .claude-plugin), and pass
when resolving against the marketplace root (marketplace_root).

They also verify that ALL components are discovered for a plugin with
components, and empty arrays for a plugin without components.
"""

from pathlib import Path
import json

import pytest

from curator import add_marketplace, load_registry
from tests.conftest import make_anthropic_marketplace


def _plugins_by_name(registry: dict) -> dict:
    return {p["name"]: p for p in registry.get("plugins", [])}


def test_relative_sources_discovers_components(tmp_path, registry_fixture):
    """
    Uses Anthropic-style layout with RELATIVE plugin sources:
      marketplace/.claude-plugin/marketplace.json -> ["plugins/p1", "plugins/p2"]

    - p1 has all components and MUST be discovered
    - p2 has no components and MUST have empty arrays
    - source paths in registry MUST be absolute and correct
    """
    marketplace_root, p1_dir, p2_dir = make_anthropic_marketplace(tmp_path)

    # Run indexing
    add_marketplace(str(marketplace_root))

    # Validate registry contents
    registry = load_registry()
    by_name = _plugins_by_name(registry)

    # Expect exactly two plugins
    assert set(by_name.keys()) == {"p1", "p2"}

    # p1 (with components)
    p1 = by_name["p1"]
    assert Path(p1["source"]) == p1_dir.resolve()
    assert p1["commands"] == ["commands/c1.md"]
    assert p1["agents"] == ["agents/a1.md"]
    assert p1["skills"] == ["skills/s1"]
    assert p1["hooks"] == [{"event": "SessionStart", "command": "echo \"p1 start\""}]
    assert p1["mcps"] == ["srv1"]

    # p2 (without components)
    p2 = by_name["p2"]
    assert Path(p2["source"]) == p2_dir.resolve()
    assert p2["commands"] == []
    assert p2["agents"] == []
    assert p2["skills"] == []
    assert p2["hooks"] == []
    assert p2["mcps"] == []


def test_regression_not_resolved_against_claude_dir(tmp_path, registry_fixture):
    """
    Critical regression: marketplace plugin sources MUST be resolved relative to
    the marketplace ROOT, not `.claude-plugin`.

    Set up a DECOY at:
      <marketplace>/.claude-plugin/plugins/p1/fake.md

    Real plugin lives at:
      <marketplace>/plugins/p1

    Assert the real path is chosen (absolute), and components are discovered.
    This test fails if add_marketplace() uses marketplace_file.parent.
    """
    marketplace_root, p1_dir, _ = make_anthropic_marketplace(tmp_path)

    # Create decoy under .claude-plugin/plugins/p1
    decoy = marketplace_root / ".claude-plugin" / "plugins" / "p1"
    decoy.mkdir(parents=True, exist_ok=True)
    (decoy / "fake.md").write_text("decoy content\n")

    # Run indexing
    add_marketplace(str(marketplace_root))

    # Validate registry chooses REAL plugin path and components
    registry = load_registry()
    by_name = _plugins_by_name(registry)
    assert "p1" in by_name
    p1 = by_name["p1"]

    # Must pick the real plugins/p1, NOT .claude-plugin/plugins/p1
    assert Path(p1["source"]) == p1_dir.resolve()

    # Components must be discovered from real plugin
    assert p1["commands"] == ["commands/c1.md"]
    assert p1["agents"] == ["agents/a1.md"]
    assert p1["skills"] == ["skills/s1"]
    assert p1["hooks"] == [{"event": "SessionStart", "command": "echo \"p1 start\""}]
    assert p1["mcps"] == ["srv1"]

