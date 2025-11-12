#!/usr/bin/env python3
"""Test hierarchical selection logic"""

# Mock data for testing
items = [
    ("━━━ PLUGIN-A ━━━", [2, 3, 5, 6]),  # Plugin header with all child indices
    ("  COMMANDS (2)", [2, 3]),          # Type header with its children
    ("    analyze", "plugin-a:command:analyze"),
    ("    build", "plugin-a:command:build"),
    ("  AGENTS (2)", [5, 6]),            # Type header with its children
    ("    backend", "plugin-a:agent:backend"),
    ("    frontend", "plugin-a:agent:frontend"),
    ("━━━ PLUGIN-B ━━━", [9]),           # Plugin header with all child indices
    ("  COMMANDS (1)", [9]),              # Type header with its children
    ("    deploy", "plugin-b:command:deploy"),
]

headers_info = {0, 1, 4, 7, 8}  # Indices that are headers

# Test selection logic
def test_selection():
    selected = set()

    # Test 1: Select plugin header (index 0)
    print("Test 1: Selecting plugin header (should select indices 2,3,5,6)")
    _, id_or_group = items[0]
    for idx in id_or_group:
        selected.add(idx)
    print(f"Selected: {selected}")
    assert selected == {2, 3, 5, 6}, "Plugin selection failed"

    # Test 2: Select type header (index 4)
    selected.clear()
    print("\nTest 2: Selecting AGENTS header (should select indices 5,6)")
    _, id_or_group = items[4]
    for idx in id_or_group:
        selected.add(idx)
    print(f"Selected: {selected}")
    assert selected == {5, 6}, "Type selection failed"

    # Test 3: Select individual item
    selected.clear()
    print("\nTest 3: Selecting individual item (index 2)")
    selected.add(2)
    print(f"Selected: {selected}")
    assert selected == {2}, "Individual selection failed"

    print("\n✓ All tests passed!")


if __name__ == "__main__":
    test_selection()