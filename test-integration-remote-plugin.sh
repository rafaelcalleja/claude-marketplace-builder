#!/bin/bash
#
# Integration Test Script for Plugin Curator - Remote Plugin via GitHub
#
# Tests real-world scenario:
# - Adding a real plugin from GitHub (zpaper-com/ClaudeKit)
# - Verifying component discovery (commands, agents, hooks)
# - Validating that registry contains correct data
# - Idempotent operations (can run multiple times safely)
#
# Usage: ./test-integration-remote-plugin.sh
#

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Test counter
TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

# Function to print test status
print_test() {
    local status=$1
    local message=$2
    TESTS_RUN=$((TESTS_RUN + 1))

    if [ "$status" = "PASS" ]; then
        echo -e "${GREEN}✓${NC} TEST $TESTS_RUN: $message"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo -e "${RED}✗${NC} TEST $TESTS_RUN: $message"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
}

# Function to print section header
print_section() {
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

# Backup existing registry if it exists
backup_registry() {
    if [ -f "registry.json" ]; then
        cp registry.json registry.json.backup
        echo -e "${YELLOW}ℹ${NC} Backed up existing registry to registry.json.backup"
    fi
}

# Restore registry from backup
restore_registry() {
    if [ -f "registry.json.backup" ]; then
        mv registry.json.backup registry.json
        echo -e "${YELLOW}ℹ${NC} Restored registry from backup"
    fi
}

# Clean up test registry
cleanup_registry() {
    if [ -f "registry.json" ]; then
        rm registry.json
        echo -e "${YELLOW}ℹ${NC} Cleaned up test registry"
    fi
}

# Trap to ensure cleanup on exit
cleanup_on_exit() {
    echo ""
    print_section "Cleanup"
    cleanup_registry
    restore_registry
}
trap cleanup_on_exit EXIT

# Start tests
print_section "Plugin Curator Integration Tests - Remote Plugin (GitHub)"
echo "Testing with Python: $(./venv/bin/python --version)"
echo "Working directory: $SCRIPT_DIR"
echo ""

# Test 1: Prerequisites check
print_section "Test 1: Prerequisites"
backup_registry
cleanup_registry

if [ -d "venv" ]; then
    print_test "PASS" "Virtual environment exists"
else
    print_test "FAIL" "Virtual environment missing"
    exit 1
fi

if ./venv/bin/python -c "import typer, textual" 2>/dev/null; then
    print_test "PASS" "Required dependencies installed (typer, textual)"
else
    print_test "FAIL" "Missing dependencies"
    exit 1
fi

# Check git is installed
if command -v git >/dev/null 2>&1; then
    print_test "PASS" "Git is installed"
else
    print_test "FAIL" "Git not installed (required for remote plugins)"
    exit 1
fi

# Test 2: Add remote plugin from GitHub (feiskyer/claude-code-settings)
print_section "Test 2: Add Remote Plugin - feiskyer/claude-code-settings"
echo -e "${YELLOW}ℹ${NC} Testing with: https://github.com/feiskyer/claude-code-settings"
echo -e "${YELLOW}ℹ${NC} This plugin has agents, commands, and .mcp.json"

output=$(./venv/bin/python curator.py add-plugin https://github.com/feiskyer/claude-code-settings 2>&1)

if echo "$output" | grep -q "Cloning plugin"; then
    print_test "PASS" "Plugin clone initiated"
else
    print_test "FAIL" "Plugin clone failed"
fi

if echo "$output" | grep -q "Indexed claude-code-settings"; then
    print_test "PASS" "Plugin indexed successfully"
else
    print_test "FAIL" "Plugin indexing failed"
fi

# Test 3: Verify registry structure
print_section "Test 3: Registry Structure Validation"

if [ -f "registry.json" ]; then
    print_test "PASS" "Registry file created"
else
    print_test "FAIL" "Registry file not created"
    exit 1
fi

# Verify plugin is in registry
if grep -q "claude-code-settings" registry.json 2>/dev/null; then
    print_test "PASS" "claude-code-settings plugin found in registry"
else
    print_test "FAIL" "claude-code-settings plugin not in registry"
fi

# Test 4: Verify component discovery
print_section "Test 4: Component Discovery Validation"

# Extract component counts from registry
if ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]

# claude-code-settings has agents, commands, and mcps
print(f'Commands: {len(plugin[\"commands\"])}')
print(f'Agents: {len(plugin[\"agents\"])}')
print(f'Hooks: {len(plugin.get(\"hooks\", []))}')
print(f'Skills: {len(plugin.get(\"skills\", []))}')
print(f'MCPs: {len(plugin.get(\"mcps\", []))}')

# Verify at least some components were discovered
assert len(plugin['commands']) > 0 or len(plugin['agents']) > 0 or len(plugin.get('mcps', [])) > 0, 'No components discovered'
print('Component discovery working')
" 2>/dev/null; then
    print_test "PASS" "Components discovered from remote plugin"
else
    print_test "FAIL" "Component discovery failed"
fi

# Test 5: Verify commands discovered
print_section "Test 5: Commands Discovery"

commands_count=$(./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]
print(len(plugin['commands']))
" 2>/dev/null)

if [ "$commands_count" -gt 0 ]; then
    print_test "PASS" "claude-code-settings has $commands_count commands discovered"

    # List discovered commands
    echo -e "${YELLOW}ℹ${NC} Discovered commands:"
    ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]
for cmd in plugin['commands'][:5]:  # Show first 5
    print(f'    - {cmd}')
" 2>/dev/null
else
    echo -e "${YELLOW}⚠${NC} No commands discovered (plugin may not have any)"
fi

# Test 6: Verify agents discovered
print_section "Test 6: Agents Discovery"

agents_count=$(./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]
print(len(plugin['agents']))
" 2>/dev/null)

if [ "$agents_count" -gt 0 ]; then
    print_test "PASS" "claude-code-settings has $agents_count agents discovered"

    # List discovered agents
    echo -e "${YELLOW}ℹ${NC} Discovered agents:"
    ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]
for agent in plugin['agents'][:5]:  # Show first 5
    print(f'    - {agent}')
" 2>/dev/null
else
    echo -e "${YELLOW}⚠${NC} No agents discovered (plugin may not have any)"
fi

# Test 7: Verify source path is absolute
print_section "Test 7: Source Path Validation"

source_path=$(./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
plugin = [p for p in registry['plugins'] if 'claude-code-settings' in p['name']][0]
print(plugin['source'])
" 2>/dev/null)

if [[ "$source_path" = /* ]]; then
    print_test "PASS" "Source path is absolute: $source_path"
else
    print_test "FAIL" "Source path is not absolute: $source_path"
fi

# Test 8: Idempotency - Add same plugin again
print_section "Test 8: Idempotency Test"
echo -e "${YELLOW}ℹ${NC} Adding same plugin again (should update, not duplicate)"

plugin_count_before=$(./venv/bin/python -c "import json; print(len(json.load(open('registry.json'))['plugins']))" 2>/dev/null)

./venv/bin/python curator.py add-plugin https://github.com/feiskyer/claude-code-settings >/dev/null 2>&1

plugin_count_after=$(./venv/bin/python -c "import json; print(len(json.load(open('registry.json'))['plugins']))" 2>/dev/null)

if [ "$plugin_count_before" -eq "$plugin_count_after" ]; then
    print_test "PASS" "Plugin count unchanged (idempotent): $plugin_count_after plugin(s)"
else
    print_test "FAIL" "Plugin count changed: $plugin_count_before → $plugin_count_after (not idempotent)"
fi

# Test 9: Performance test
print_section "Test 9: Performance Test"

start_time=$(date +%s%N)
./venv/bin/python curator.py add-plugin https://github.com/feiskyer/claude-code-settings >/dev/null 2>&1
end_time=$(date +%s%N)

duration_ms=$(( (end_time - start_time) / 1000000 ))

if [ "$duration_ms" -lt 5000 ]; then
    print_test "PASS" "Plugin re-add fast: ${duration_ms}ms (< 5s)"
else
    print_test "FAIL" "Plugin re-add slow: ${duration_ms}ms"
fi

# Final summary
print_section "Test Summary"
echo ""
echo -e "Total tests run:    ${BLUE}$TESTS_RUN${NC}"
echo -e "Tests passed:       ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests failed:       ${RED}$TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    echo ""
    echo "Registry contents:"
    ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
print(f'  Version: {registry[\"version\"]}')
print(f'  Plugins: {len(registry[\"plugins\"])}')
for plugin in registry['plugins']:
    print(f'    - {plugin[\"name\"]} ({len(plugin[\"commands\"])} commands, {len(plugin[\"agents\"])} agents)')
"
    exit 0
else
    echo -e "${RED}✗ Some tests failed${NC}"
    exit 1
fi
