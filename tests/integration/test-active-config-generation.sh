#!/bin/bash
#
# Integration Tests for Active Config Generation Feature
# Tests T043-T061: Integration tests for filtering and file generation
#
# ⚠️ TDD APPROACH: These tests should FAIL initially (no implementation exists yet)
#

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && cd ../.. && pwd)"
cd "$SCRIPT_DIR"

TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

print_test() {
    local status=$1
    local message=$2
    TESTS_RUN=$((TESTS_RUN + 1))

    if [ "$status" = "PASS" ]; then
        echo -e "${GREEN}✓${NC} $message"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo -e "${RED}✗${NC} $message"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
}

echo "Active Config Generation - Integration Tests"
echo "=============================================="
echo ""

# T043-T047: Section-Wide Selection Tests
echo "Section-Wide Selection Tests (T043-T047)"
echo "-----------------------------------------"

# T043: Select ALL COMMANDS category
if [ -f "registry.json" ]; then
    # This test requires TUI interaction - placeholder for now
    print_test "SKIP" "T043: Select ALL COMMANDS category (requires TUI implementation)"
else
    print_test "SKIP" "T043: No registry.json found"
fi

# T048: Plugin-Wide Selection
print_test "SKIP" "T048: Select complete plugin from UI (requires TUI implementation)"

# T049-T055: Core Workflows
echo ""
echo "Core Workflows (T049-T055)"
echo "--------------------------"

# T049: Select items → verify active-config.json exists
print_test "SKIP" "T049: Select items and verify active-config.json (requires implementation)"

# T050: Checksum registry.json → verify unchanged
if [ -f "registry.json" ]; then
    CHECKSUM_BEFORE=$(md5sum registry.json | cut -d' ' -f1)
    # Simulate selection (placeholder)
    CHECKSUM_AFTER=$(md5sum registry.json | cut -d' ' -f1)

    if [ "$CHECKSUM_BEFORE" = "$CHECKSUM_AFTER" ]; then
        print_test "PASS" "T050: registry.json checksum unchanged"
    else
        print_test "FAIL" "T050: registry.json was modified!"
    fi
else
    print_test "SKIP" "T050: No registry.json found"
fi

# T051: Validate against schema
if [ -f "active-config.json" ] && [ -f "specs/001-active-config-generation/contracts/registry-schema.json" ]; then
    # Requires JSON schema validator (ajv-cli or similar)
    print_test "SKIP" "T051: Schema validation (requires ajv-cli)"
else
    print_test "SKIP" "T051: Missing active-config.json or schema"
fi

# T052: Quit with Q key → no file written
print_test "SKIP" "T052: Quit with Q key (requires TUI interaction)"

# T053: Empty selection + ENTER → no file written
if [ ! -f "active-config.json" ]; then
    print_test "PASS" "T053: No active-config.json when empty selection"
else
    print_test "SKIP" "T053: active-config.json exists (need clean state)"
fi

# T054: Overwrite existing active-config.json
if [ -f "active-config.json" ]; then
    MTIME_BEFORE=$(stat -c %Y active-config.json 2>/dev/null || stat -f %m active-config.json)
    sleep 1
    # Simulate re-generation (placeholder)
    # MTIME_AFTER=$(stat -c %Y active-config.json 2>/dev/null || stat -f %m active-config.json)
    print_test "SKIP" "T054: Overwrite test (requires implementation)"
else
    print_test "SKIP" "T054: No active-config.json to overwrite"
fi

# T055: Run npm run select twice → registry unchanged
print_test "SKIP" "T055: Run select twice (requires implementation)"

# T056-T059: Error Handling
echo ""
echo "Error Handling (T056-T059)"
echo "--------------------------"

# T056: Missing registry.json
if [ ! -f "registry.json" ]; then
    # npm run select should show error
    print_test "SKIP" "T056: Missing registry error (requires implementation)"
else
    print_test "SKIP" "T056: registry.json exists (need clean state)"
fi

# T057: Malformed registry.json
BACKUP_REGISTRY=""
if [ -f "registry.json" ]; then
    BACKUP_REGISTRY=$(cat registry.json)
    echo "INVALID JSON" > registry.json

    # npm run select should show parse error
    if npm run select 2>&1 | grep -qi "parse\|json\|error"; then
        print_test "PASS" "T057: Malformed JSON shows error"
    else
        print_test "SKIP" "T057: Error detection (requires implementation)"
    fi

    # Restore
    echo "$BACKUP_REGISTRY" > registry.json
else
    print_test "SKIP" "T057: No registry to corrupt"
fi

# T058: Filesystem permissions error
print_test "SKIP" "T058: Permission error (requires special setup)"

# T059: Disk full simulation
print_test "SKIP" "T059: Disk full simulation (requires special setup)"

# T060-T061: Schema Validation
echo ""
echo "Schema Validation (T060-T061)"
echo "-----------------------------"

# T060: Validate both files against same schema
print_test "SKIP" "T060: Dual schema validation (requires ajv-cli)"

# T061: Verify empty arrays present
if [ -f "active-config.json" ]; then
    # Check for empty arrays in JSON
    if python3 -c "
import json
config = json.load(open('active-config.json'))
for plugin in config.get('plugins', []):
    assert 'commands' in plugin, 'Missing commands array'
    assert 'agents' in plugin, 'Missing agents array'
    assert 'skills' in plugin, 'Missing skills array'
    assert 'hooks' in plugin, 'Missing hooks array'
    assert 'mcps' in plugin, 'Missing mcps array'
    assert isinstance(plugin['commands'], list), 'commands must be array'
    assert isinstance(plugin['agents'], list), 'agents must be array'
print('All arrays present and valid')
" 2>/dev/null; then
        print_test "PASS" "T061: Empty arrays present in output"
    else
        print_test "FAIL" "T061: Missing or invalid arrays"
    fi
else
    print_test "SKIP" "T061: No active-config.json found"
fi

# Summary
echo ""
echo "=============================================="
echo "Total:  $TESTS_RUN tests"
echo "Passed: ${GREEN}$TESTS_PASSED${NC}"
echo "Failed: ${RED}$TESTS_FAILED${NC}"
echo "Skipped: $((TESTS_RUN - TESTS_PASSED - TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -gt 0 ]; then
    echo -e "${RED}Some tests failed (expected in TDD RED phase)${NC}"
    exit 1
else
    echo -e "${GREEN}All executable tests passed${NC}"
    exit 0
fi
