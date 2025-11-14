# Migration Guide: Blessed to Ink TUI

**Version**: 2.0.0
**Date**: November 2025
**Audience**: Users and Developers

---

## Overview

The curator TUI has been migrated from the **blessed** library to **Ink** (a React-based terminal UI framework). This guide explains what changed, what stayed the same, and how to use the new TUI.

---

## What Changed

### Under the Hood 🔧

- **UI Framework**: Blessed → Ink (React-based)
- **Architecture**: Imperative event-driven → Declarative React components
- **Dependencies**: blessed@0.1.81 → ink@3.2.0 + react@18.3.1
- **Code Structure**: Single 550-line file → Modular React components

### What Stayed the Same ✅

- **All keyboard shortcuts** (identical behavior)
- **Visual design** (same colors, layout, structure)
- **Config output** (active-config.json format unchanged)
- **Performance** (< 100ms response, < 500ms startup)
- **Terminal compatibility** (works on same terminals)

---

## For End Users

### Quick Start

No changes required! Use the TUI exactly as before:

```bash
# Same command
npm run select

# Or if using dist/
node dist/cli.js select
```

### Keyboard Shortcuts (Unchanged)

| Key | Action |
|-----|--------|
| **↑ / ↓** | Navigate up/down through items |
| **Space** | Toggle selection (select/deselect) |
| **Tab** | Switch to next plugin tab |
| **Shift+Tab** | Switch to previous plugin tab |
| **Enter** | Confirm selection and generate config |
| **q** | Quit without saving |
| **Ctrl+C** | Exit immediately |

### Visual Indicators (Same)

- `[ ]` - Unselected item
- `[✓]` - Selected item
- `[▣]` - Partially selected (some children selected)
- **Blue background** - Current cursor position
- **Green text** - Selected items
- **Yellow text** - Partially selected groups
- **Gray text** - Unselected items

### What to Expect

**First Launch**:
- Same startup time (< 500ms)
- Same visual layout
- Same responsive behavior

**During Use**:
- Identical navigation feel
- Same selection behavior
- Same performance

**On Exit**:
- Same config output location (active-config.json)
- Same file structure
- Terminal restored properly

---

## For Developers

### Installation

If installing fresh:

```bash
npm install
```

Dependencies are updated automatically via package.json.

### Development

**Run TUI in dev mode**:
```bash
# TypeScript source (recommended)
npx tsx src/select-ink.tsx

# Or build first
npm run build
node dist/cli.js select
```

**Testing**:
```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test suite
npm test TreeView.test.tsx
```

### Code Structure

**New Component Architecture**:
```
src/
├── components/
│   ├── App.tsx              # Main app with state management
│   ├── TreeView.tsx         # Hierarchical tree display
│   ├── PluginTabs.tsx       # Tab navigation
│   ├── StatusBar.tsx        # Title and help text
│   ├── ErrorBoundary.tsx    # Error handling
│   └── types.ts             # Component interfaces
├── lib/
│   ├── tree-utils.ts        # Tree algorithms
│   ├── selection-manager.ts # Selection logic
│   ├── color-support.ts     # Terminal color detection
│   ├── registry.ts          # Registry operations (unchanged)
│   └── types.ts             # Core types (unchanged)
└── select-ink.tsx           # Entry point
```

**Key Files**:
- Entry point: `src/select-ink.tsx`
- Main app: `src/components/App.tsx`
- CLI command: `src/commands/select.ts`

### API Compatibility

**Registry Format**: Unchanged
```json
{
  "version": "1.0.0",
  "plugins": [
    {
      "name": "plugin-name",
      "source": "local",
      "commands": [],
      "agents": [],
      "skills": [],
      "hooks": [],
      "mcps": []
    }
  ]
}
```

**Config Output**: Unchanged
```json
{
  "version": "1.0.0",
  "plugins": [
    {
      "name": "selected-plugin",
      "source": "local",
      "commands": ["selected/command.md"],
      ...
    }
  ]
}
```

### Testing

**Component Testing** (new):
```typescript
import { render } from 'ink-testing-library';
import { TreeView } from '../src/components/TreeView';

it('renders tree items', () => {
  const { lastFrame } = render(
    <TreeView {...mockProps} />
  );
  expect(lastFrame()).toContain('Command 1');
});
```

**Integration Testing**:
```typescript
import { render } from 'ink-testing-library';
import { App } from '../src/components/App';

it('loads registry and displays plugins', () => {
  const { lastFrame } = render(<App />);
  expect(lastFrame()).toContain('plugin-name');
});
```

**Known Limitation**: ink-testing-library v2 doesn't properly simulate keyboard events. Manual testing required for keyboard interactions.

---

## Breaking Changes

### None for End Users ✅

The TUI works identically from a user perspective. No workflow changes.

### For Developers 🔧

**If you modified blessed code**:
- Blessed files deleted in v2.0.0
- Must now modify Ink React components
- Component-based architecture instead of monolithic file

**If you wrote blessed tests**:
- Blessed test files removed
- New component tests use ink-testing-library
- See `tests/unit/components/` for examples

**Dependencies**:
- blessed@0.1.81 removed
- ink@3.2.0 added
- react@18.3.1 added (peer dependency)

---

## Troubleshooting

### TUI Won't Launch

**Issue**: Error about missing dependencies
```
Solution: npm install
```

**Issue**: TypeScript errors
```
Solution: npm run build
```

### Terminal Issues

**Issue**: Terminal in raw mode after crash
```bash
# Reset terminal
reset
# or
stty sane
```

**Issue**: Colors not displaying
```bash
# Check terminal support
echo $COLORTERM
echo $TERM

# Should see: truecolor or 256color
```

**Issue**: Layout corruption on resize
```
Solution: This is fixed in Ink version - upgrade if on old version
```

### Performance Issues

**Issue**: Slow startup with large registry
```
Expected: < 500ms for 10 plugins
If slower: Check registry file size, reduce plugins
```

**Issue**: Laggy navigation
```
Expected: < 100ms input response
If slower: Check terminal emulator performance
```

### Test Failures

**Issue**: Keyboard tests failing
```
Known limitation: ink-testing-library v2
Solution: Manual testing, or wait for v3 upgrade
```

---

## Migration Checklist

### For Projects Using This Tool

- [ ] Update to v2.0.0
- [ ] Run `npm install` to get new dependencies
- [ ] Test TUI launches: `npm run select`
- [ ] Verify config generation works
- [ ] Check terminal compatibility on your systems
- [ ] Update any automation scripts (if needed - usually none)

### For Contributors

- [ ] Pull latest changes
- [ ] Run `npm install`
- [ ] Run tests: `npm test`
- [ ] Review new component structure in `src/components/`
- [ ] Read testing guide in `specs/004-ink-migration/quickstart.md`
- [ ] Check `CONTRIBUTING.md` for updated guidelines (if any)

---

## FAQ

### Why migrate from blessed to Ink?

1. **Maintainability**: React component model more maintainable
2. **Modern**: Ink actively maintained, blessed is older
3. **Testing**: Better testing story with React ecosystem
4. **Type Safety**: Better TypeScript support

### Will blessed version still work?

No, blessed code removed in v2.0.0. Use v1.x if you need blessed.

### Do I need to learn React?

**End users**: No
**Contributors**: Helpful, but Ink documentation covers basics

### What if I find a bug?

Report issues with:
- Terminal emulator and version
- Steps to reproduce
- Expected vs actual behavior
- Error messages if any

### Can I roll back to blessed?

Yes, use v1.x releases. But Ink version is recommended.

### Performance differences?

None noticeable. Both versions meet < 100ms response target.

---

## Resources

### Documentation

- **Ink**: https://github.com/vadimdemedes/ink
- **React Basics**: https://react.dev/learn
- **Component Tests**: `specs/004-ink-migration/quickstart.md`
- **Architecture**: `specs/004-ink-migration/data-model.md`

### Getting Help

- Check `specs/004-ink-migration/` for design docs
- Read test examples in `tests/unit/components/`
- Review implementation in `src/components/`

### Contributing

Contributions welcome! New component-based structure makes it easier to:
- Add new features (create new component)
- Fix bugs (isolated component changes)
- Write tests (component unit tests)

---

## Version History

### v2.0.0 (November 2025)
- ✅ Migrated from blessed to Ink
- ✅ 100% feature parity
- ✅ Improved error handling
- ✅ Better terminal compatibility
- ✅ 82% test coverage

### v1.x (Previous)
- Based on blessed library
- Monolithic implementation
- Stable and working

---

## Rollback Guide

If you need to rollback:

```bash
# Revert to last blessed version
git checkout v1.x.x

# Or use npm
npm install @claude/curator@1.x
```

---

**Guide Version**: 1.0
**Last Updated**: November 2025
**Maintained By**: Development Team
