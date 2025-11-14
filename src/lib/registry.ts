import { resolve } from 'path';
import { readJSON, writeJSON } from './filesystem';
import { RegistryError } from './errors';
import { Registry, Plugin } from './types';

/**
 * Default registry file path
 */
const DEFAULT_REGISTRY_PATH = 'registry.json';

/**
 * Load registry from file
 *
 * @param path Path to registry.json (defaults to ./registry.json)
 * @returns Parsed and validated registry
 * @throws RegistryError if file not found or invalid
 */
export async function loadRegistry(path: string = DEFAULT_REGISTRY_PATH): Promise<Registry> {
  const registryPath = resolve(process.cwd(), path);

  try {
    const registry = await readJSON<Registry>(registryPath);
    validateRegistry(registry);
    return registry;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new RegistryError(
        `Registry file not found at ${registryPath}. Run 'curator discover' first.`,
        'ENOENT'
      );
    }
    if (error instanceof RegistryError) {
      throw error;
    }
    throw new RegistryError(
      `Failed to load registry: ${error.message}`,
      error.code
    );
  }
}

/**
 * Save registry to file with atomic write
 *
 * @param registry Registry object to save
 * @param path Path to registry.json (defaults to ./registry.json)
 * @throws RegistryError on write failure
 */
export async function saveRegistry(
  registry: Registry,
  path: string = DEFAULT_REGISTRY_PATH
): Promise<void> {
  const registryPath = resolve(process.cwd(), path);

  try {
    validateRegistry(registry);
    await writeJSON(registryPath, registry);
  } catch (error: any) {
    if (error instanceof RegistryError) {
      throw error;
    }
    throw new RegistryError(
      `Failed to save registry: ${error.message}`,
      error.code
    );
  }
}

/**
 * Validate registry structure
 *
 * @param registry Registry to validate
 * @throws RegistryError if validation fails
 */
export function validateRegistry(registry: any): asserts registry is Registry {
  if (!registry) {
    throw new RegistryError('Registry is null or undefined', 'INVALID_REGISTRY');
  }

  if (typeof registry !== 'object') {
    throw new RegistryError('Registry must be an object', 'INVALID_REGISTRY');
  }

  if (!registry.version || typeof registry.version !== 'string') {
    throw new RegistryError('Registry must have a version string', 'INVALID_REGISTRY');
  }

  if (!Array.isArray(registry.plugins)) {
    throw new RegistryError('Registry must have a plugins array', 'INVALID_REGISTRY');
  }

  // Validate each plugin has required fields
  registry.plugins.forEach((plugin: any, index: number) => {
    if (!plugin.name || typeof plugin.name !== 'string') {
      throw new RegistryError(
        `Plugin at index ${index} missing required 'name' field`,
        'INVALID_PLUGIN'
      );
    }
  });
}

/**
 * Filter registry based on selected component IDs
 * Port from select-blessed-v3.ts with immutability
 *
 * @param registry Full registry
 * @param selectedIds Set of component IDs (format: "plugin:type:path")
 * @returns Filtered registry containing only selected components
 */
export function filterRegistry(
  registry: Registry,
  selectedIds: Set<string>
): Registry {
  const filtered: Registry = {
    version: registry.version,
    plugins: [],
  };

  for (const plugin of registry.plugins) {
    const filteredPlugin: Plugin = {
      name: plugin.name,
      source: plugin.source,
      commands: plugin.commands?.filter((cmd) =>
        selectedIds.has(`${plugin.name}:command:${cmd}`)
      ) || [],
      agents: plugin.agents?.filter((agent) =>
        selectedIds.has(`${plugin.name}:agent:${agent}`)
      ) || [],
      skills: plugin.skills?.filter((skill) =>
        selectedIds.has(`${plugin.name}:skill:${skill}`)
      ) || [],
      hooks: plugin.hooks?.filter((hook, idx) =>
        selectedIds.has(`${plugin.name}:hook:${hook.event}:${idx}`)
      ) || [],
      mcps: plugin.mcps?.filter((mcp) =>
        selectedIds.has(`${plugin.name}:mcp:${mcp.name}`)
      ) || [],
    };

    // Only include plugins with at least one selected component
    const hasComponents =
      (filteredPlugin.commands?.length ?? 0) > 0 ||
      (filteredPlugin.agents?.length ?? 0) > 0 ||
      (filteredPlugin.skills?.length ?? 0) > 0 ||
      (filteredPlugin.hooks?.length ?? 0) > 0 ||
      (filteredPlugin.mcps?.length ?? 0) > 0;

    if (hasComponents) {
      filtered.plugins.push(filteredPlugin);
    }
  }

  return filtered;
}

/**
 * Merge plugins into registry, handling duplicates
 * If plugin exists, merge components; otherwise add new plugin
 *
 * @param registry Existing registry
 * @param plugins Plugins to merge
 * @returns New registry with merged plugins
 */
export function mergePlugins(registry: Registry, plugins: Plugin[]): Registry {
  const merged: Registry = {
    version: registry.version,
    plugins: [...registry.plugins],
  };

  for (const newPlugin of plugins) {
    const existingIndex = merged.plugins.findIndex(
      (p) => p.name === newPlugin.name
    );

    if (existingIndex >= 0) {
      // Merge components (union of arrays, removing duplicates)
      const existing = merged.plugins[existingIndex];
      merged.plugins[existingIndex] = {
        name: newPlugin.name,
        source: newPlugin.source || existing.source,
        commands: [...new Set([...(existing.commands || []), ...(newPlugin.commands || [])])],
        agents: [...new Set([...(existing.agents || []), ...(newPlugin.agents || [])])],
        skills: [...new Set([...(existing.skills || []), ...(newPlugin.skills || [])])],
        hooks: [...(existing.hooks || []), ...(newPlugin.hooks || [])],
        mcps: [...new Set([...(existing.mcps || []), ...(newPlugin.mcps || [])])],
      };
    } else {
      // Add new plugin
      merged.plugins.push(newPlugin);
    }
  }

  return merged;
}
