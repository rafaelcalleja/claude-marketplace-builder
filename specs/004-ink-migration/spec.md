# Feature Specification: TUI Library Migration from Blessed to Ink

**Feature Branch**: `004-ink-migration`
**Created**: 2025-11-13
**Status**: Draft
**Input**: User description: "Replace blessed with ink for TUI - features and tests replacement with similar version and functionality"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Interactive Plugin Selection (Priority: P1)

Users launch the component selector and navigate through plugins using keyboard controls to select commands, agents, skills, hooks, and MCPs. The interface displays a hierarchical tree structure with visual indicators for selections and provides immediate feedback on user actions.

**Why this priority**: This is the core functionality of the TUI - without basic navigation and selection, no other features matter. It represents the minimum viable product.

**Independent Test**: Can be fully tested by launching the TUI, navigating with arrow keys, selecting items with space, and confirming with enter. Delivers immediate value by allowing users to curate their plugin configuration.

**Acceptance Scenarios**:

1. **Given** the TUI is launched with a valid registry, **When** user presses up/down arrow keys, **Then** the cursor moves between items in the tree
2. **Given** the cursor is on a selectable item, **When** user presses space, **Then** the item's checkbox toggles between selected and unselected
3. **Given** items are selected, **When** user presses enter, **Then** active-config.json is generated with only selected components
4. **Given** the TUI is running, **When** user presses 'q' or Ctrl+C, **Then** the application exits cleanly without generating config
5. **Given** the cursor is on a parent node, **When** user presses space, **Then** all child items are selected/deselected together

---

### User Story 2 - Multi-Plugin Navigation (Priority: P2)

Users switch between different plugin tabs to explore and select components from multiple plugins in a single session. Visual indicators show which plugin is currently active and how many items are selected across all plugins.

**Why this priority**: Essential for projects using multiple plugins, but users can still get value from P1 with single-plugin configurations.

**Independent Test**: Can be tested by loading a registry with multiple plugins, pressing Tab to switch between them, and verifying selections persist across tab switches.

**Acceptance Scenarios**:

1. **Given** multiple plugins exist in the registry, **When** user presses Tab, **Then** the interface switches to the next plugin's component tree
2. **Given** user has selected items in plugin A, **When** user switches to plugin B and back to plugin A, **Then** previous selections in plugin A are preserved
3. **Given** user is on the last plugin tab, **When** user presses Tab, **Then** the interface wraps around to the first plugin
4. **Given** the user is on any plugin, **When** user presses Shift+Tab, **Then** the interface switches to the previous plugin

---

### User Story 3 - Visual Selection Feedback (Priority: P3)

Users see clear visual indicators for selection states including individual selections, partial group selections, and complete group selections. The interface uses colors and symbols to communicate state at a glance.

**Why this priority**: Enhances usability but isn't required for basic functionality. Users can still complete tasks without sophisticated visual feedback.

**Independent Test**: Can be tested by selecting various combinations of items and verifying that checkboxes and colors accurately reflect selection states (empty, checked, partially checked).

**Acceptance Scenarios**:

1. **Given** a group node with some but not all children selected, **When** user views the parent node, **Then** it displays a partial selection indicator
2. **Given** a group node with all children selected, **When** user views the parent node, **Then** it displays a full selection indicator
3. **Given** the cursor is on an item, **When** user views the interface, **Then** the current item is highlighted with a distinct background color
4. **Given** items are selected, **When** user views the tree, **Then** selected items display with checkmark symbols and distinct colors

---

### User Story 4 - Terminal Compatibility and Cleanup (Priority: P2)

The application runs reliably across different terminal emulators and operating systems, handling edge cases like terminal resizing, unexpected termination, and different color support levels. Terminal state is properly restored after exit.

**Why this priority**: Critical for production use but not required for initial testing. Users can still test core functionality in standard terminals.

**Independent Test**: Can be tested by running the TUI in various terminals (xterm, iTerm2, Windows Terminal), resizing windows during operation, and verifying clean exit behavior.

**Acceptance Scenarios**:

1. **Given** the TUI is running, **When** user resizes the terminal window, **Then** the interface adapts to new dimensions without corruption
2. **Given** the TUI exits (normally or via Ctrl+C), **When** control returns to shell, **Then** cursor is visible and terminal is in normal mode
3. **Given** the TUI runs in a terminal with limited color support, **When** interface renders, **Then** it gracefully degrades to available colors
4. **Given** the TUI crashes unexpectedly, **When** error occurs, **Then** terminal state is restored before exit

---

### Edge Cases

- What happens when the registry file contains no plugins?
- How does the system handle a registry with a single plugin that has no components?
- What happens if the user has insufficient permissions to write active-config.json?
- How does the interface behave on terminals with very small dimensions (e.g., 40x10)?
- What happens if the user launches the TUI in a non-interactive environment (piped input/output)?
- How does the system handle Unicode characters in plugin or component names in terminals without Unicode support?
- What happens if the terminal is forcibly closed (SIGKILL) during operation?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render an interactive terminal user interface using the Ink library and React components
- **FR-002**: System MUST display plugins in a tabbed interface with keyboard navigation (Tab/Shift+Tab)
- **FR-003**: System MUST render a hierarchical tree structure for each plugin showing commands, agents, skills, hooks, and MCPs
- **FR-004**: Users MUST be able to navigate tree items using arrow keys (up/down)
- **FR-005**: Users MUST be able to select/deselect items using the space key, with selections persisting across tab switches
- **FR-006**: System MUST display visual indicators (checkboxes, colors) for selection states: unselected, fully selected, and partially selected
- **FR-007**: Users MUST be able to confirm selections with enter key, triggering generation of active-config.json
- **FR-008**: Users MUST be able to exit without saving using 'q' key or Ctrl+C
- **FR-009**: System MUST preserve terminal state, restoring cursor visibility and raw mode settings on exit
- **FR-010**: System MUST support parent node selection that selects/deselects all child nodes simultaneously
- **FR-011**: System MUST filter the registry to include only selected components when generating active-config.json
- **FR-012**: System MUST handle empty selections gracefully by exiting without creating active-config.json
- **FR-013**: System MUST maintain functional parity with existing blessed implementation (same keyboard shortcuts, same selection behavior)
- **FR-014**: System MUST update all existing integration tests to work with Ink-based implementation
- **FR-015**: System MUST update all existing unit tests to work with Ink-based components
- **FR-016**: System MUST remove all blessed dependencies from package.json
- **FR-017**: System MUST render within standard terminal dimensions (minimum 80x24)

### Key Entities

- **Plugin**: Represents a collection of Claude Code components from a single source, containing commands, agents, skills, hooks, and MCPs
- **TreeNode**: Hierarchical structure representing either a section header (with children) or a selectable component (leaf node), with properties for id, name, selection state, and parent-child relationships
- **Selection State**: Tracks user's component selections across all plugins, maintained as a set of component IDs that persists across tab navigation
- **Registry**: Complete catalog of available plugins and their components, loaded from registry.json at startup
- **Active Config**: Filtered subset of the registry containing only user-selected components, written to active-config.json

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can navigate and select components with the same keyboard shortcuts as the blessed implementation (no relearning required)
- **SC-002**: The TUI renders and responds to input within 100ms on typical development machines
- **SC-003**: All existing integration tests pass with the new Ink implementation (100% test compatibility)
- **SC-004**: All existing unit tests pass or are successfully migrated to test Ink components
- **SC-005**: The TUI runs on major terminal emulators (xterm, iTerm2, Windows Terminal, GNOME Terminal) without visual corruption
- **SC-006**: Users can complete the selection workflow (navigate, select, confirm) in the same number of keystrokes as the blessed version
- **SC-007**: The generated active-config.json has identical structure and content to the blessed version for the same selections
- **SC-008**: Terminal state is properly restored on exit in 100% of test cases (no lingering raw mode, hidden cursor, or broken terminal state)
- **SC-009**: The application handles terminal resize events without requiring restart
- **SC-010**: Zero blessed-related dependencies remain in package.json after migration

## Scope *(mandatory)*

### In Scope

- Complete replacement of blessed library with Ink library
- Migration of main TUI implementation (select-blessed-v3.ts and related files)
- Update of command integration layer (src/commands/select.ts)
- Migration of all integration tests that simulate TUI interactions
- Migration of all unit tests that validate TUI behavior
- Update of package.json to remove blessed dependencies and add Ink dependencies
- Documentation of any behavioral changes or migration notes
- Preservation of all existing keyboard shortcuts and navigation patterns
- Preservation of visual design (colors, layout, structure) to the extent possible with Ink

### Out of Scope

- Adding new features or functionality beyond blessed parity
- Changing keyboard shortcuts or navigation patterns
- Redesigning the visual layout or component organization
- Adding new component types beyond existing commands, agents, skills, hooks, and MCPs
- Performance optimizations beyond ensuring comparable responsiveness to blessed
- Adding new terminal capabilities not present in blessed version (e.g., mouse support)
- Modifying the registry.json structure or active-config.json format
- Changes to the underlying filtering or config generation logic
- Migration of deprecated TUI versions (select-blessed-v1, v2, v4, v5) - only v3 is in active use

## Assumptions *(mandatory)*

- **Assumption 1**: Ink version 5.x provides sufficient terminal control primitives to replicate blessed functionality
- **Assumption 2**: The blessed-based implementation in select-blessed-v3.ts is the canonical reference implementation
- **Assumption 3**: Test files in tests/integration/ related to blessed TUI can be migrated to test Ink components using Ink's testing utilities
- **Assumption 4**: React 18.x is already available as a dependency (required by Ink)
- **Assumption 5**: Terminal emulator support is limited to modern terminals with ANSI color support (xterm-256color or equivalent)
- **Assumption 6**: The project will continue using TypeScript with strict type checking
- **Assumption 7**: The minimum supported Node.js version (18+) is compatible with Ink 5.x requirements

## Dependencies *(optional)*

### External Dependencies

- **Ink library (5.x)**: Core React-based TUI framework - must be installed and compatible with project's Node.js version
- **React (18.x)**: Already present as a dependency, required by Ink
- **react package**: Ink's peer dependency for component rendering

### Internal Dependencies

- **Registry loading system**: The TUI depends on valid registry.json files being present
- **Active config writer**: The TUI depends on the writeActiveConfig() function for output generation
- **Filter registry logic**: The TUI depends on filterRegistry() function to process selections
- **Type definitions**: The TUI depends on type definitions from src/lib/types (Registry, Plugin, TreeNode, etc.)

### Blocking Dependencies

None - all required dependencies are available and can be installed via npm.

## Non-Functional Requirements *(optional)*

### Performance

- TUI initialization (from launch to first render) completes within 500ms for registries with up to 10 plugins
- Keyboard input response time (from keypress to visual update) is under 50ms to maintain perception of instant response
- Tree rendering for plugins with up to 100 components completes within 200ms

### Compatibility

- Must work on Linux, macOS, and Windows operating systems
- Must support terminals with minimum 256-color capability
- Must gracefully degrade on terminals with limited color support (8-color)
- Must respect standard terminal environment variables (TERM, COLORTERM)

### Reliability

- TUI must not leave terminal in broken state under any exit condition (normal exit, Ctrl+C, unhandled error)
- Selection state must persist accurately across all tab navigation scenarios
- Generated config files must match blessed version output byte-for-byte for identical selections

### Maintainability

- Code structure should follow Ink's component-based patterns for easier future maintenance
- React components should be functionally decomposed (separate components for tree, tabs, status, etc.)
- Type definitions should leverage TypeScript's type system to prevent common TUI state bugs
