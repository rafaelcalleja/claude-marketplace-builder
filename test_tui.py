#!/usr/bin/env python3
"""Test simple TUI without /dev/tty requirement"""

import sys


def simple_multi_select(items, headers):
    """Simple multi-select without terminal control."""
    selected = set()

    while True:
        print("\033[2J\033[H")  # Clear screen
        print("=" * 60)
        print("Plugin Component Selector")
        print("=" * 60)
        print()

        for i, item in enumerate(items):
            if i in headers:
                # Header line
                print(f"\n{item}")
            else:
                # Selectable item
                mark = "[x]" if i in selected else "[ ]"
                print(f"{i:3}. {mark} {item}")

        print()
        print("-" * 60)
        print("Enter number to toggle (comma-separated for multiple)")
        print("Type 'done' to confirm, 'quit' to cancel, 'all' to select all")
        print("-" * 60)

        try:
            choice = input("Choice: ").strip()

            if choice == 'quit':
                return []
            elif choice == 'done':
                return selected
            elif choice == 'all':
                selected = {i for i in range(len(items)) if i not in headers}
            elif choice == 'none':
                selected = set()
            else:
                # Parse numbers
                for num_str in choice.split(','):
                    try:
                        num = int(num_str.strip())
                        if 0 <= num < len(items) and num not in headers:
                            if num in selected:
                                selected.remove(num)
                            else:
                                selected.add(num)
                    except ValueError:
                        continue
        except (KeyboardInterrupt, EOFError):
            return []


# Test
if __name__ == "__main__":
    test_items = [
        "━━━ PLUGIN-A ━━━",
        "  COMMANDS (2)",
        "    analyze",
        "    build",
        "━━━ PLUGIN-B ━━━",
        "  AGENTS (1)",
        "    reviewer"
    ]

    test_headers = {0, 1, 4, 5}  # Header indices

    result = simple_multi_select(test_items, test_headers)
    print("\nSelected indices:", sorted(result))