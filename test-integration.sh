#!/bin/bash
#
# Integration Test Script for Plugin Curator
#
# Tests real-world scenarios including:
# - Adding marketplace from official Anthropic repository
# - Adding local plugins
# - Registry validation
# - Idempotent operations (can run multiple times safely)
#
# Usage: ./test-integration.sh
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
print_section "Plugin Curator Integration Tests"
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

# Test 2: Empty registry initialization
print_section "Test 2: Empty Registry Initialization"

if ./venv/bin/python curator.py select 2>&1 | grep -q "Registry is empty"; then
    print_test "PASS" "Empty registry shows 'Registry is empty'"
else
    print_test "FAIL" "Empty registry error message incorrect"
fi

# Test 3: Add marketplace from official Anthropic repository (REAL TEST)
print_section "Test 3: Add Marketplace - Official Anthropic Repository"
echo -e "${YELLOW}ℹ${NC} Testing with: https://github.com/anthropics/claude-code"

output=$(./venv/bin/python curator.py add-marketplace https://github.com/anthropics/claude-code 2>&1)

if echo "$output" | grep -q "Cloning marketplace"; then
    print_test "PASS" "Marketplace clone initiated"
else
    print_test "FAIL" "Marketplace clone failed"
fi

if echo "$output" | grep -q "Marketplace indexed"; then
    print_test "PASS" "Marketplace indexed successfully"
else
    print_test "FAIL" "Marketplace indexing failed"
fi

# Check that plugins were added to registry
if [ -f "registry.json" ]; then
    plugin_count=$(./venv/bin/python -c "import json; print(len(json.load(open('registry.json'))['plugins']))" 2>/dev/null)

    if [ "$plugin_count" -gt 0 ]; then
        print_test "PASS" "Registry contains $plugin_count plugins"
    else
        print_test "FAIL" "No plugins in registry"
    fi
else
    print_test "FAIL" "Registry file not created"
fi

# Test 4: Idempotency - Add same marketplace again
print_section "Test 4: Idempotency Test"
echo -e "${YELLOW}ℹ${NC} Adding same marketplace again (should update, not duplicate)"

plugin_count_before=$(./venv/bin/python -c "import json; print(len(json.load(open('registry.json'))['plugins']))" 2>/dev/null)

./venv/bin/python curator.py add-marketplace https://github.com/anthropics/claude-code >/dev/null 2>&1

plugin_count_after=$(./venv/bin/python -c "import json; print(len(json.load(open('registry.json'))['plugins']))" 2>/dev/null)

if [ "$plugin_count_before" -eq "$plugin_count_after" ]; then
    print_test "PASS" "Plugin count unchanged (idempotent): $plugin_count_after plugins"
else
    print_test "FAIL" "Plugin count changed: $plugin_count_before → $plugin_count_after (not idempotent)"
fi

# Test 5: Registry structure validation
print_section "Test 5: Registry Structure Validation"

if ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
assert 'version' in registry, 'Missing version field'
assert 'plugins' in registry, 'Missing plugins field'
assert isinstance(registry['plugins'], list), 'Plugins must be a list'
for plugin in registry['plugins']:
    assert 'name' in plugin, 'Plugin missing name'
    assert 'source' in plugin, 'Plugin missing source'
    assert 'commands' in plugin, 'Plugin missing commands'
    assert 'agents' in plugin, 'Plugin missing agents'
    assert 'skills' in plugin, 'Plugin missing skills'
    assert 'hooks' in plugin, 'Plugin missing hooks'
    assert 'mcps' in plugin, 'Plugin missing mcps'
print('Registry structure valid')
" 2>/dev/null; then
    print_test "PASS" "Registry has valid structure"
else
    print_test "FAIL" "Registry structure validation failed"
fi

# Test 6: Create local test plugin
print_section "Test 6: Local Plugin Test"

# Create temporary test plugin
TEST_PLUGIN_DIR="/tmp/test-curator-plugin-$$"
mkdir -p "$TEST_PLUGIN_DIR/.claude-plugin"
mkdir -p "$TEST_PLUGIN_DIR/commands"

cat > "$TEST_PLUGIN_DIR/.claude-plugin/plugin.json" <<EOF
{
  "name": "test-local-plugin",
  "version": "1.0.0",
  "description": "Test plugin for integration testing"
}
EOF

cat > "$TEST_PLUGIN_DIR/commands/test-cmd.md" <<EOF
# Test Command
This is a test command for integration testing.
EOF

# Add local plugin
if ./venv/bin/python curator.py add-plugin "$TEST_PLUGIN_DIR" 2>&1 | grep -q "Indexed test-local-plugin"; then
    print_test "PASS" "Local plugin added successfully"
else
    print_test "FAIL" "Failed to add local plugin"
fi

# Verify plugin is in registry
if grep -q "test-local-plugin" registry.json 2>/dev/null; then
    print_test "PASS" "Local plugin found in registry"
else
    print_test "FAIL" "Local plugin not in registry"
fi

# Test 7: Plugin component discovery
print_section "Test 7: Plugin Component Discovery"

# Check if test plugin discovered its command
if ./venv/bin/python -c "
import json
registry = json.load(open('registry.json'))
test_plugin = [p for p in registry['plugins'] if p['name'] == 'test-local-plugin'][0]
assert len(test_plugin['commands']) == 1, f'Expected 1 command, found {len(test_plugin[\"commands\"])}'
assert 'test-cmd.md' in test_plugin['commands'][0], 'Command not discovered correctly'
print('Component discovery working')
" 2>/dev/null; then
    print_test "PASS" "Components discovered correctly"
else
    print_test "FAIL" "Component discovery failed"
fi

# Test 8: Performance test
print_section "Test 8: Performance Test"

start_time=$(date +%s%N)
./venv/bin/python curator.py add-plugin "$TEST_PLUGIN_DIR" >/dev/null 2>&1
end_time=$(date +%s%N)

duration_ms=$(( (end_time - start_time) / 1000000 ))

if [ "$duration_ms" -lt 1000 ]; then
    print_test "PASS" "Plugin addition fast: ${duration_ms}ms (< 1s)"
else
    print_test "FAIL" "Plugin addition slow: ${duration_ms}ms"
fi

# Cleanup test plugin
rm -rf "$TEST_PLUGIN_DIR"

# Test 9: Registry persistence
print_section "Test 9: Registry Persistence"

if [ -f "registry.json" ] && [ -s "registry.json" ]; then
    print_test "PASS" "Registry file persisted and non-empty"
else
    print_test "FAIL" "Registry file missing or empty"
fi

# Verify JSON is valid
if ./venv/bin/python -c "import json; json.load(open('registry.json'))" 2>/dev/null; then
    print_test "PASS" "Registry contains valid JSON"
else
    print_test "FAIL" "Registry JSON is invalid"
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
for plugin in registry['plugins'][:5]:  # Show first 5
    print(f'    - {plugin[\"name\"]}')
if len(registry['plugins']) > 5:
    print(f'    ... and {len(registry[\"plugins\"]) - 5} more')
"
    exit 0
else
    echo -e "${RED}✗ Some tests failed${NC}"
    exit 1
fi
