# Test Coverage Matrix: Complete Validation

## 🎯 Test Scenarios Required

### **1. add-plugin**
Test debe cubrir: `addPlugin({ source, pluginDir, registryPath })`

| Scenario | Source Type | plugin.json | Custom Paths | Status |
|----------|-------------|-------------|--------------|--------|
| **Local - Defaults** | Local path | None | No | ✅ Tested |
| **Local - With plugin.json (metadata only)** | Local path | Yes (name, version, etc.) | No | ✅ Tested |
| **Local - Custom commands (string)** | Local path | Yes | `commands: "./my-commands/"` | ❌ **MISSING** |
| **Local - Custom commands (array)** | Local path | Yes | `commands: ["./file1.md"]` | ❌ **MISSING** |
| **Local - Custom agents (string)** | Local path | Yes | `agents: "./my-agents/"` | ❌ **MISSING** |
| **Local - Custom agents (array)** | Local path | Yes | `agents: ["./agent1.md"]` | ❌ **MISSING** |
| **Local - Explicit skills** | Local path | Yes | `skills: ["./skill1"]` | ❌ **MISSING** |
| **Local - Custom hooks path** | Local path | Yes | `hooks: "./config/hooks.json"` | ❌ **MISSING** |
| **Local - Custom MCP path** | Local path | Yes | `mcpServers: "./config/mcp.json"` | ❌ **MISSING** |
| **Local - Fully custom** | Local path | Yes | All fields custom | ❌ **MISSING** |
| **Local - Mixed custom/default** | Local path | Yes | Some custom, some default | ❌ **MISSING** |
| **Remote Git - Defaults** | Git URL | None | No | ✅ Tested (mocked) |
| **Remote Git - With plugin.json** | Git URL | Yes | Yes | ❌ **MISSING** |
| **Remote Git - Custom paths** | Git URL | Yes | Yes (all variants) | ❌ **MISSING** |

---

### **2. add-marketplace**
Test debe cubrir: `addMarketplace({ source, pluginDir, registryPath })`

| Scenario | Source Type | marketplace.json | Plugin Types | Custom Paths | Status |
|----------|-------------|------------------|--------------|--------------|--------|
| **Local - Default plugins** | Local path | Yes | All defaults | No | ✅ Tested |
| **Local - Mixed plugins** | Local path | Yes | Some with plugin.json | No | ✅ Tested |
| **Local - Plugins with custom paths** | Local path | Yes | All with custom paths | Yes | ❌ **MISSING** |
| **Local - Mixed custom/default** | Local path | Yes | Mix of custom & default | Yes | ❌ **MISSING** |
| **Remote Git - Default plugins** | Git URL | Yes | All defaults | No | ❌ **MISSING** |
| **Remote Git - Custom paths** | Git URL | Yes | With custom paths | Yes | ❌ **MISSING** |
| **Remote Git - Real anthropics** | `anthropics/claude-code` | Yes | Real structure | No | ❌ **MISSING** |

---

## 📊 Current Test Coverage

### ✅ **What IS Tested**

#### **Discovery (Low-Level)**
- ✅ `discoverPlugins()` - direct function calls
- ✅ `discoverSinglePlugin()` - direct function calls
- ✅ All plugin.json variations (synthetic tests)
- ✅ Real-world plugins (anthropics/claude-code)
- ✅ Path normalization
- ✅ Component discovery (commands, agents, skills, hooks, mcps)

#### **add-plugin (Command)**
- ✅ Local plugin - defaults only
- ✅ Local plugin - with metadata plugin.json
- ✅ Remote git plugin - defaults (mocked)
- ✅ Multiple plugins sequentially
- ✅ Conflict handling (skip/overwrite)
- ✅ Same-named plugins from different sources
- ✅ Registry formatting
- ✅ Complex plugin (all component types)

#### **add-marketplace (Command)**
- ✅ Local marketplace - defaults only
- ✅ Multiple plugins in marketplace
- ✅ Conflict handling (skip/overwrite)
- ✅ Same-named plugins from different sources
- ✅ Multiple marketplaces sequentially
- ✅ Mix of valid/invalid plugins
- ✅ Preserving existing registry

---

### ❌ **What is MISSING**

#### **add-plugin with Custom Paths**
1. ❌ Local plugin with `commands` as string (custom directory)
2. ❌ Local plugin with `commands` as array (explicit files)
3. ❌ Local plugin with `agents` as string
4. ❌ Local plugin with `agents` as array
5. ❌ Local plugin with explicit `skills` array
6. ❌ Local plugin with custom `hooks` path
7. ❌ Local plugin with custom `mcpServers` path
8. ❌ Local plugin with ALL custom paths (fully custom)
9. ❌ Local plugin with MIXED custom/default paths
10. ❌ Remote Git plugin with custom paths

#### **add-marketplace with Custom Paths**
11. ❌ Local marketplace where ALL plugins have custom paths
12. ❌ Local marketplace with MIX of custom & default plugins
13. ❌ Remote Git marketplace (any configuration)
14. ❌ Remote Git marketplace with custom paths
15. ❌ **Real remote marketplace**: `add-marketplace anthropics/claude-code`

---

## 🎯 Critical Missing Tests

### **Priority 1: add-plugin with plugin.json Custom Paths**

These tests would verify the ENTIRE pipeline:
1. Read plugin.json ✅ (tested in discovery)
2. Parse custom paths ✅ (tested in discovery)
3. **Create registry entry correctly** ❌ NOT TESTED
4. **Write to registry.json** ❌ NOT TESTED
5. **Verify paths in final registry** ❌ NOT TESTED

**Gap**: We test discovery in isolation, but NOT the full `add-plugin` command with custom paths.

### **Priority 2: add-marketplace with Mixed Plugins**

These tests would verify:
1. Marketplace with plugins using custom paths
2. Marketplace with mix of custom & default
3. Real-world marketplace cloning (anthropics/claude-code)

---

## 📋 Test Scenarios to Add

### **Test Group 1: add-plugin with Custom Paths (10 tests)**

```typescript
describe('add-plugin with plugin.json custom paths', () => {
  it('should handle commands as string (custom directory)');
  it('should handle commands as array (explicit files)');
  it('should handle agents as string (custom directory)');
  it('should handle agents as array (explicit files)');
  it('should handle skills as explicit array');
  it('should handle custom hooks path');
  it('should handle custom mcpServers path');
  it('should handle fully custom plugin (all paths)');
  it('should handle mixed custom/default paths');
  it('should verify correct registry output with custom paths');
});
```

### **Test Group 2: add-marketplace with Custom Paths (5 tests)**

```typescript
describe('add-marketplace with plugin.json custom paths', () => {
  it('should handle marketplace where all plugins have custom paths');
  it('should handle marketplace with mix of custom & default plugins');
  it('should handle remote Git marketplace');
  it('should handle remote Git marketplace with custom paths');
  it('should handle real anthropics/claude-code marketplace');
});
```

### **Test Group 3: End-to-End Integration (3 tests)**

```typescript
describe('End-to-end integration with custom paths', () => {
  it('should add local plugin with custom paths and verify in registry');
  it('should add marketplace with custom plugins and verify all in registry');
  it('should handle real-world scenario: clone + add + verify');
});
```

---

## 🔍 What We're Actually Testing

### **Current State**
```
Discovery Functions (Low-Level)
  ↓
  ✅ Tested with all variations
  ✅ Tested with real plugins
  ✅ Tested path normalization

add-plugin / add-marketplace (High-Level)
  ↓
  ✅ Tested with DEFAULTS ONLY
  ❌ NOT tested with custom paths
  ❌ NOT tested end-to-end with plugin.json
```

### **Problem**
We verify that:
- ✅ Discovery can READ custom paths from plugin.json
- ✅ Discovery can FIND components from custom locations
- ❌ **But NOT that the full command writes correct data to registry.json**

---

## 🎯 Gap Analysis

### **Example Missing Test**

**Scenario**: User runs `add-plugin /path/to/plugin` where plugin has:
```json
{
  "name": "my-plugin",
  "commands": ["./src/cmd1.md", "./src/cmd2.md"]
}
```

**What we test**:
- ✅ `discoverCommands()` returns `["src/cmd1.md", "src/cmd2.md"]`

**What we DON'T test**:
- ❌ `addPlugin()` writes those paths to registry.json
- ❌ `registry.json` has correct format
- ❌ Paths are preserved through the full pipeline
- ❌ Can load registry and get same paths back

---

## 📊 Coverage Metrics

### **Current Coverage**
```
Discovery Layer:     100% ✅
Command Layer:        60% ⚠️  (only defaults tested)
Integration (E2E):    40% ⚠️  (missing custom paths)
```

### **Missing Coverage**
```
add-plugin + custom paths:         0% ❌
add-marketplace + custom paths:    0% ❌
Real remote marketplace:           0% ❌
```

---

## 🚀 Recommended Action Plan

### **Phase 1: add-plugin Custom Paths (High Priority)**
Create 10 tests covering all plugin.json variations in add-plugin workflow.

**Why**: This is the most direct path users will take.

### **Phase 2: add-marketplace Custom Paths (Medium Priority)**
Create 5 tests for marketplace scenarios with custom paths.

**Why**: Users will use marketplaces with mixed plugin types.

### **Phase 3: Real-World Integration (Medium Priority)**
Test actual Git cloning and real anthropics/claude-code marketplace.

**Why**: Validates the complete user journey.

---

## ✅ Acceptance Criteria

A test is considered complete when it verifies:

1. **Input**: Plugin/marketplace with specific plugin.json config
2. **Action**: Run `addPlugin()` or `addMarketplace()`
3. **Output**: Verify `registry.json` contains:
   - ✅ Correct plugin name
   - ✅ Correct component paths
   - ✅ Paths normalized (no `./`)
   - ✅ All components discovered
   - ✅ Valid JSON structure

4. **Round-trip**: Load registry and verify data intact

---

## 📝 Summary

**Total Test Scenarios**: 18 missing
- add-plugin custom paths: 10 tests
- add-marketplace custom paths: 5 tests
- End-to-end integration: 3 tests

**Current Gap**: We test discovery in isolation, but NOT the full command pipeline with custom paths.

**Impact**: Medium-High (users can't verify custom paths work end-to-end)

**Recommendation**: Add Phase 1 tests (add-plugin custom paths) immediately.
