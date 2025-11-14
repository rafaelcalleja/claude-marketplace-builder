/**
 * Type definitions for Active Config Generation feature
 * Based on data-model.md from specs/001-active-config-generation/
 */

/**
 * Hook configuration for event triggers
 * Config fragments pattern - stores complete configuration inline
 */
export interface Hook {
  /** Stable identifier: {pluginName}:{event}:{index} */
  id: string;
  /** Event name extracted from hooks.json object key */
  event: string;
  /** Complete configuration wrapper */
  config: {
    /** Hook type: "command", "function", etc. */
    type: string;
    /** Tool matcher regex (optional) */
    matcher?: string;
    /** Shell command to execute when event fires */
    command: string;
    /** Optional timeout in milliseconds */
    timeout?: number;
    /** Forward compatibility for future fields */
    [key: string]: any;
  };
}

/**
 * MCP server configuration
 * Config fragments pattern - stores complete configuration inline
 */
export interface Mcp {
  /** Stable identifier: {pluginName}:{mcpName} */
  id: string;
  /** MCP server name (filesystem, postgres, etc.) */
  name: string;
  /** Complete server configuration */
  config: {
    /** Executable command */
    command: string;
    /** Command arguments (optional) */
    args?: string[];
    /** Environment variables (optional) */
    env?: Record<string, string>;
    /** Forward compatibility for future fields */
    [key: string]: any;
  };
}

/**
 * PluginJson - Configuration from .claude-plugin/plugin.json
 * All fields are optional with sensible defaults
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
 * Plugin entity representing a single plugin with its components
 */
export interface Plugin {
  name: string;
  source?: string;
  commands?: string[];
  agents?: string[];
  skills?: string[];
  hooks?: Hook[];
  mcps?: Mcp[];
}

/**
 * Registry entity - top-level container for plugin catalog
 * Used by both registry.json (full catalog) and active-config.json (filtered subset)
 */
export interface Registry {
  version: string;
  plugins: Plugin[];
}

/**
 * TreeNode for blessed TUI hierarchical display
 */
export interface TreeNode {
  name: string;
  id: string;
  children?: TreeNode[];
  extended?: boolean;
}
