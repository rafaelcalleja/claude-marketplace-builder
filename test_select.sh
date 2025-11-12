#!/bin/bash
# Test script to simulate selections

echo "Testing hierarchical selection..."
echo ""
echo "Test 1: Select individual item (2)"
echo "2" | uv run python curator.py select
echo ""

echo "Test 2: Select type header (1 - all commands)"
echo "1" | uv run python curator.py select
echo ""

echo "Test 3: Select plugin header (0 - entire plugin)"
echo "0" | uv run python curator.py select
