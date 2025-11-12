.PHONY: help test test-unit test-integration test-integration-remote test-all coverage clean install check-deps

# Default target
help:
	@echo "Plugin Curator - Test Suite"
	@echo ""
	@echo "Available targets:"
	@echo "  make install                 - Create venv and install dependencies"
	@echo "  make check-deps              - Check if required dependencies are installed"
	@echo "  make test-unit               - Run unit tests with pytest"
	@echo "  make test-integration        - Run integration test (marketplace)"
	@echo "  make test-integration-remote - Run integration test (remote plugin)"
	@echo "  make test-all                - Run all tests (unit + integration)"
	@echo "  make coverage                - Run tests with coverage report"
	@echo "  make clean                   - Remove test artifacts and cache"
	@echo ""

# Check dependencies
check-deps:
	@echo "Checking dependencies..."
	@which python3 > /dev/null || (echo "✖ Python3 not found" && exit 1)
	@which git > /dev/null || (echo "✖ Git not found" && exit 1)
	@[ -d venv ] || (echo "✖ Virtual environment not found. Run 'make install'" && exit 1)
	@./venv/bin/python -c "import typer, textual" 2>/dev/null || (echo "✖ Missing dependencies. Run 'make install'" && exit 1)
	@echo "✓ All dependencies installed"

# Install dependencies
install:
	@echo "Creating virtual environment..."
	python3 -m venv venv
	@echo "Installing dependencies..."
	./venv/bin/pip install --upgrade pip
	./venv/bin/pip install -r requirements.txt
	./venv/bin/pip install -r requirements-test.txt
	@echo "✓ Installation complete"

# Run unit tests with pytest
test-unit: check-deps
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Running Unit Tests (pytest)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./venv/bin/pytest tests/ -v --tb=short

# Run integration test for marketplace
test-integration: check-deps
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Running Integration Tests (Marketplace)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./test-integration.sh

# Run integration test for remote plugin
test-integration-remote: check-deps
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Running Integration Tests (Remote Plugin)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./test-integration-remote-plugin.sh

# Run ALL tests (unit + integration)
test-all: check-deps
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Running COMPLETE Test Suite"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo ""
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "1. Unit Tests (pytest)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./venv/bin/pytest tests/ -v --tb=short || (echo "✖ Unit tests failed" && exit 1)
	@echo ""
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "2. Integration Test - Marketplace (Anthropic)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./test-integration.sh || (echo "✖ Integration test (marketplace) failed" && exit 1)
	@echo ""
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "3. Integration Test - Remote Plugin (GitHub)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./test-integration-remote-plugin.sh || (echo "✖ Integration test (remote) failed" && exit 1)
	@echo ""
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "✓ ALL TESTS PASSED!"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Run tests with coverage
coverage: check-deps
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Running Tests with Coverage"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	./venv/bin/pytest tests/ -v \
		--cov=curator \
		--cov-report=term-missing \
		--cov-report=html
	@echo ""
	@echo "✓ Coverage report generated in htmlcov/index.html"

# Clean test artifacts
clean:
	@echo "Cleaning test artifacts..."
	rm -rf .pytest_cache
	rm -rf htmlcov
	rm -rf .coverage
	rm -f registry.json
	rm -f registry.json.backup
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete
	@echo "✓ Clean complete"

# Quick test (no integration)
test: test-unit

# CI target (for GitHub Actions, etc.)
ci: check-deps test-all coverage
