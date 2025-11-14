# Release Checklist: TUI Library Migration from Blessed to Ink

**Feature Branch**: `004-ink-migration`
**Release Version**: 2.0.0-alpha.2 (or 2.0.0 for stable)
**Migration Date**: 2025-11-14
**Status**: Pre-Release Verification

---

## Overview

This checklist ensures the Ink migration is complete, tested, and ready for production release. Complete all items before merging to main and releasing.

---

## Phase 8: Final Cleanup Tasks

### Dependency Management

- [ ] **T071**: Remove blessed dependencies from package.json
  - [ ] Remove `blessed@0.1.81`
  - [ ] Remove `@types/blessed@0.1.25`
  - [ ] Remove `blessed-contrib@4.11.0`
  - [ ] Verify: `npm list blessed` returns empty

- [ ] **T072**: Update package.json scripts
  - [ ] Verify `"select"` script points to Ink entry point
  - [ ] Update any blessed-specific scripts
  - [ ] Verify all scripts still work

- [ ] **T073**: Verify tsconfig.json excludes blessed files
  - [ ] Check exclude list contains `src/select-blessed*.ts`
  - [ ] Verify no blessed files in compilation

- [ ] **T074-T075**: Delete blessed source files
  - [ ] Delete `src/select-blessed-v3.ts`
  - [ ] Delete `src/select-blessed-v3.js` (if exists)
  - [ ] Delete `src/select-blessed.ts` (if exists)
  - [ ] Delete `src/select-blessed-v2.ts` (if exists)
  - [ ] Delete `src/select-blessed-v4.ts` (if exists)
  - [ ] Delete `src/select-blessed-v5.ts` (if exists)
  - [ ] Delete any other blessed-related files

### Build & Test Verification

- [ ] **T076**: Build verification
  - [ ] Run: `npm run build`
  - [ ] Verify: No TypeScript errors
  - [ ] Verify: dist/ folder created successfully
  - [ ] Verify: dist/cli.js has executable permissions
  - [ ] Check: No blessed imports in compiled output

- [ ] **T077**: Test suite verification
  - [ ] Run: `npm test`
  - [ ] Verify: All tests pass (excluding known ink-testing-library limitations)
  - [ ] Check: 353+ tests passing
  - [ ] Check: 30+ test suites passing
  - [ ] Review: Any new test failures

- [ ] **T078**: Dependency verification
  - [ ] Run: `npm list blessed`
  - [ ] Verify: No blessed packages listed
  - [ ] Run: `npm list ink`
  - [ ] Verify: ink@3.2.0 present
  - [ ] Run: `npm list react`
  - [ ] Verify: react@18.3.1 present

### Manual Testing

- [ ] **T079**: Keyboard shortcuts verification
  - [ ] Test: Up/Down arrow navigation works
  - [ ] Test: Space key toggles selection
  - [ ] Test: Enter key generates active-config.json
  - [ ] Test: 'q' key exits without saving
  - [ ] Test: Ctrl+C exits gracefully
  - [ ] Test: Tab key switches plugins (if multiple)
  - [ ] Test: Shift+Tab switches plugins backwards
  - [ ] Verify: All shortcuts match blessed behavior exactly

- [ ] **T080**: Config output verification
  - [ ] Generate config with Ink version
  - [ ] Generate same config with blessed version (if available)
  - [ ] Compare: Verify active-config.json structure identical
  - [ ] Check: Same plugins selected
  - [ ] Check: Same components selected
  - [ ] Check: JSON formatting matches

- [ ] **T081**: Terminal emulator testing
  - [ ] **Linux - xterm**:
    - [ ] Launch TUI successfully
    - [ ] Navigation works
    - [ ] Colors render correctly
    - [ ] No visual corruption
    - [ ] Exit restores terminal state

  - [ ] **macOS - iTerm2** (if available):
    - [ ] Launch TUI successfully
    - [ ] Navigation works
    - [ ] Colors render correctly
    - [ ] No visual corruption
    - [ ] Exit restores terminal state

  - [ ] **Windows - Windows Terminal** (if available):
    - [ ] Launch TUI successfully
    - [ ] Navigation works
    - [ ] Colors render correctly
    - [ ] No visual corruption
    - [ ] Exit restores terminal state

  - [ ] **Linux - GNOME Terminal** (if available):
    - [ ] Launch TUI successfully
    - [ ] Navigation works
    - [ ] Colors render correctly
    - [ ] No visual corruption
    - [ ] Exit restores terminal state

- [ ] **T082**: Performance benchmarks
  - [ ] Measure: TUI initialization time with 10-plugin registry
  - [ ] Verify: < 500ms initialization (SC-002)
  - [ ] Measure: Input response latency
  - [ ] Verify: < 100ms response time (SC-002)
  - [ ] Test: Large registry (50+ components)
  - [ ] Verify: No performance degradation

### Documentation

- [ ] **T083**: CLAUDE.md verification
  - [ ] Check: Ink patterns documented
  - [ ] Check: Component structure explained
  - [ ] Check: Testing approach described
  - [ ] Check: No blessed references remain

- [ ] **T084**: README.md updates
  - [ ] Update: Dependencies section (Ink instead of blessed)
  - [ ] Update: Testing instructions for Ink
  - [ ] Add: Troubleshooting section for Ink-specific issues
  - [ ] Add: Terminal compatibility notes
  - [ ] Update: Development setup instructions

- [ ] **T085**: Migration notes
  - [ ] Document: Any behavioral differences from blessed
  - [ ] Document: Known limitations (ink-testing-library keyboard tests)
  - [ ] Document: Terminal compatibility matrix
  - [ ] Create: Migration changelog entry

---

## Success Criteria Verification

### SC-001: Keyboard Shortcuts
- [ ] Users can navigate with same shortcuts (no relearning)
- [ ] All blessed keyboard bindings preserved
- [ ] Manual testing confirms parity

### SC-002: Performance
- [ ] TUI renders within 100ms on typical hardware
- [ ] Input response < 100ms measured
- [ ] Initialization < 500ms for 10 plugins

### SC-003: Integration Tests
- [ ] All integration tests pass (100% compatibility)
- [ ] 353+ tests passing
- [ ] No regressions in test suite

### SC-004: Unit Tests
- [ ] All unit tests migrated to Ink
- [ ] Component tests created (67 new tests)
- [ ] Coverage > 80% achieved (82.44%)

### SC-005: Terminal Compatibility
- [ ] Works on xterm without issues
- [ ] Works on iTerm2 without issues (if tested)
- [ ] Works on Windows Terminal without issues (if tested)
- [ ] Works on GNOME Terminal without issues (if tested)

### SC-006: Keystroke Parity
- [ ] Same number of keystrokes for workflows
- [ ] Selection workflow identical
- [ ] No additional steps required

### SC-007: Config Output
- [ ] active-config.json structure identical
- [ ] Same components selected
- [ ] JSON format matches blessed

### SC-008: Terminal State
- [ ] Cursor visible after exit (100% of cases)
- [ ] Raw mode disabled after exit
- [ ] No broken terminal state ever

### SC-009: Resize Handling
- [ ] Terminal resize doesn't crash
- [ ] Layout adapts to new dimensions
- [ ] No visual corruption on resize

### SC-010: Blessed Removal
- [ ] Zero blessed dependencies in package.json
- [ ] `npm list blessed` returns empty
- [ ] No blessed imports in codebase

---

## Code Quality Checks

### TypeScript
- [ ] Strict mode enabled
- [ ] No `any` types (or justified)
- [ ] All imports typed
- [ ] No TypeScript errors

### Testing
- [ ] Test coverage > 80%
- [ ] All critical paths tested
- [ ] Edge cases covered
- [ ] Mock dependencies properly

### Architecture
- [ ] Component separation clear
- [ ] State management centralized
- [ ] Pure functions where possible
- [ ] No side effects in components

### Performance
- [ ] React.memo used appropriately
- [ ] useMemo for expensive operations
- [ ] No unnecessary re-renders
- [ ] Efficient tree algorithms

---

## Git & Version Control

### Branch Status
- [ ] All changes committed
- [ ] Commit messages clear and descriptive
- [ ] No merge conflicts with main
- [ ] Branch up to date with main

### Version Bump
- [ ] Update version in package.json
  - [ ] Major bump (2.0.0) - breaking change (blessed removal)
  - [ ] Or alpha/beta (2.0.0-alpha.2) for pre-release
- [ ] Update CHANGELOG.md with migration notes
- [ ] Tag release appropriately

### Code Review
- [ ] Self-review completed
- [ ] Architecture decisions documented
- [ ] Breaking changes noted
- [ ] Migration guide created

---

## Pre-Merge Checklist

### Final Verification
- [ ] All 85 tasks completed
- [ ] All tests passing (353+)
- [ ] Build successful
- [ ] No blessed dependencies
- [ ] Documentation updated

### Risk Assessment
- [ ] Breaking changes documented
- [ ] Rollback plan exists
- [ ] Backward compatibility considered
- [ ] User impact assessed

### Communication
- [ ] Team notified of migration
- [ ] Users informed of changes
- [ ] Migration timeline communicated
- [ ] Support prepared for questions

---

## Post-Merge Tasks

### Release
- [ ] Merge to main branch
- [ ] Create release tag (v2.0.0)
- [ ] Publish to npm (if applicable)
- [ ] Update production deployments

### Monitoring
- [ ] Monitor for issues in first 24 hours
- [ ] Check error logs
- [ ] Gather user feedback
- [ ] Address any hotfixes needed

### Documentation
- [ ] Update external documentation
- [ ] Announce migration completion
- [ ] Share lessons learned
- [ ] Archive old blessed docs

---

## Known Issues & Limitations

### Documented Limitations
- [ ] ink-testing-library v2 keyboard input limitations documented
- [ ] Manual testing required for keyboard interactions
- [ ] Workarounds or mitigations in place

### Future Improvements
- [ ] Create issue for ink-testing-library upgrade (when v3+ available)
- [ ] Consider E2E testing framework for full keyboard testing
- [ ] Plan for App.tsx coverage improvement

---

## Rollback Plan

### If Issues Arise
1. **Minor Issues**:
   - [ ] Create hotfix branch
   - [ ] Fix and test
   - [ ] Release patch version

2. **Critical Issues**:
   - [ ] Revert merge commit
   - [ ] Restore blessed version
   - [ ] Investigate in feature branch
   - [ ] Re-release when stable

### Rollback Preparation
- [ ] Blessed version tagged for rollback
- [ ] Rollback procedure documented
- [ ] Team trained on rollback process

---

## Sign-Off

### Development Team
- [ ] **Developer**: Implementation complete and tested
- [ ] **QA**: Manual testing passed all scenarios
- [ ] **Tech Lead**: Architecture reviewed and approved

### Stakeholders
- [ ] **Product**: Feature parity confirmed
- [ ] **Users**: Migration impact acceptable
- [ ] **Management**: Release approved

---

## Release Date

**Planned Release**: _______________
**Actual Release**: _______________
**Released By**: _______________

---

## Notes

### Issues Encountered


### Resolutions


### Lessons Learned


---

**Migration Status**: 🟡 In Progress (82% Complete - 70/85 tasks)
**Next Step**: Complete Phase 8 (T071-T085)
**Blocker**: None
**ETA**: Ready for release after Phase 8 completion

---

## Quick Status Check

Run these commands to verify migration status:

```bash
# Check blessed is removed
npm list blessed

# Verify build works
npm run build

# Run test suite
npm test

# Check coverage
npm test -- --coverage

# Launch TUI manually
npm run select

# Verify git status
git status
git log --oneline -10
```

Expected results:
- blessed: Not found
- build: Success
- tests: 353+ passing
- coverage: >80%
- TUI: Launches and works
- git: Clean, ready to merge
