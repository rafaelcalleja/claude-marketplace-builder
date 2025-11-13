/**
 * Type Contracts for Discovery System
 *
 * These interfaces define the data structures used in plugin component discovery.
 * Based on Python implementation analysis from research.md.
 */

/**
 * Hook - Event-command pair for registered callbacks
 *
 * This is the CORRECTED format. Current implementation returns raw matcher objects.
 *
 * @example
 * {
 *   event: "SessionStart",
 *   command: "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"
 * }
 */
export interface Hook {
  /** Event name extracted from hooks.json object key */
  event: string;

  /** Shell command to execute when event fires */
  command: string;
}

/**
 * PluginJson - Configuration from .claude-plugin/plugin.json
 *
 * This interface is MISSING in current implementation.
 * All fields are optional with sensible defaults.
 */
export interface PluginJson {
  /** Custom plugin name (default: directory name) */
  name?: string;

  /** Custom commands path or explicit file list */
  commands?: string | string[];

  /** Custom agents path or explicit file list */
  agents?: string | string[];

  /** Explicit list of skill directories */
  skills?: string[];

  /** Custom path to hooks configuration file */
  hooks?: string;

  /** Custom path to MCP configuration file */
  mcpServers?: string;
}

/**
 * ComponentPath - Union type for component location specification
 *
 * Current implementation only supports string variant.
 */
export type ComponentPath = string | string[];

/**
 * DiscoveryResult - Result of discovering a single plugin
 *
 * Existing interface, no changes needed.
 */
export interface DiscoveryResult {
  plugin: Plugin;
  warnings: string[];
}

/**
 * Plugin - Complete plugin metadata
 *
 * Existing interface, BUT hooks type is currently Hook[] (correct)
 * while implementation returns wrong format.
 */
export interface Plugin {
  name: string;
  source: string;
  commands: string[];
  agents: string[];
  skills: string[];
  hooks: Hook[];  // CRITICAL: Implementation currently returns matcher objects!
  mcps: string[];
}

/**
 * Discovery Function Signatures (CORRECTED)
 *
 * All functions now accept pluginJson parameter.
 * This is MISSING in current implementation.
 */

/**
 * Read and parse plugin.json file
 *
 * NEW FUNCTION - not in current codebase
 *
 * @param pluginPath - Absolute path to plugin directory
 * @returns Parsed PluginJson or null if missing/malformed
 */
export function readPluginJson(pluginPath: string): PluginJson | null;

/**
 * Discover hooks from hooks.json with correct flattening
 *
 * MODIFIED SIGNATURE - current version doesn't accept pluginJson
 * BROKEN IMPLEMENTATION - doesn't flatten correctly
 *
 * @param pluginPath - Absolute path to plugin directory
 * @param pluginJson - Configuration from plugin.json (or null)
 * @param verbose - Whether to log discovery messages
 * @returns Array of flattened {event, command} pairs
 */
export function discoverHooks(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<Hook[]>;

/**
 * Discover MCP servers from .mcp.json
 *
 * MODIFIED SIGNATURE - current version doesn't accept pluginJson
 * WRONG FILENAME - current looks for claude_desktop_config.json
 *
 * @param pluginPath - Absolute path to plugin directory
 * @param pluginJson - Configuration from plugin.json (or null)
 * @param verbose - Whether to log discovery messages
 * @returns Array of MCP server names (keys from mcpServers object)
 */
export function discoverMcps(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

/**
 * Discover skills with SKILL.md validation
 *
 * MODIFIED SIGNATURE - current version doesn't accept pluginJson
 * INCOMPLETE VALIDATION - current counts all directories
 *
 * @param pluginPath - Absolute path to plugin directory
 * @param pluginJson - Configuration from plugin.json (or null)
 * @param verbose - Whether to log discovery messages
 * @returns Array of skill directory paths (only those with SKILL.md)
 */
export function discoverSkills(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

/**
 * Discover commands with custom path support
 *
 * MODIFIED SIGNATURE - current version doesn't accept pluginJson
 * MISSING FEATURE - current doesn't support array-based file lists
 *
 * @param pluginPath - Absolute path to plugin directory
 * @param pluginJson - Configuration from plugin.json (or null)
 * @param verbose - Whether to log discovery messages
 * @returns Array of command file paths
 */
export function discoverCommands(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;

/**
 * Discover agents with custom path support
 *
 * MODIFIED SIGNATURE - current version doesn't accept pluginJson
 * MISSING FEATURE - current doesn't support array-based file lists
 *
 * @param pluginPath - Absolute path to plugin directory
 * @param pluginJson - Configuration from plugin.json (or null)
 * @param verbose - Whether to log discovery messages
 * @returns Array of agent file paths
 */
export function discoverAgents(
  pluginPath: string,
  pluginJson: PluginJson | null,
  verbose: boolean
): Promise<string[]>;
