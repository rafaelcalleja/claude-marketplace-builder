/**
 * PluginTabs component for Ink TUI
 * Tab navigation for switching between multiple plugins
 */

import React from 'react';
import { Box, Text } from 'ink';
import { Plugin } from '../lib/types';

export interface PluginTabsProps {
  plugins: Plugin[];
  activeTabIndex: number;
  onTabChange: (index: number) => void;
}

/**
 * PluginTabs component
 * Displays horizontal tab bar with plugin names
 * Note: Keyboard navigation is handled by parent App component
 */
export const PluginTabs: React.FC<PluginTabsProps> = ({
  plugins,
  activeTabIndex,
}) => {
  // Keyboard handling moved to App component to avoid conflicts
  // Tab/Shift+Tab navigation is handled by parent
  // onTabChange is kept in props interface for future extensibility

  // Handle edge cases
  if (plugins.length === 0) {
    return (
      <Box justifyContent="center" paddingY={1}>
        <Text color="red">No plugins available</Text>
      </Box>
    );
  }

  // Single plugin - show single tab without special styling
  if (plugins.length === 1) {
    return (
      <Box justifyContent="center" paddingY={1}>
        <Box
          paddingX={2}
          paddingY={1}
          borderStyle="single"
          borderColor="blue"
        >
          <Text color="white" bold>
            {plugins[0].name}
          </Text>
        </Box>
      </Box>
    );
  }

  // Many plugins (>5) - show compact view with just current plugin indicator
  // This prevents visual corruption with dozens of bordered boxes
  if (plugins.length > 5) {
    const currentPlugin = plugins[activeTabIndex];
    return (
      <Box justifyContent="center" paddingY={1}>
        <Text color="gray">
          Plugin {activeTabIndex + 1}/{plugins.length}:{' '}
        </Text>
        <Text color="white" backgroundColor="blue" bold>
          {' '}
          {currentPlugin.name}{' '}
        </Text>
      </Box>
    );
  }

  // Few plugins (2-5) - render full tab bar with active tab highlighting
  return (
    <Box
      flexDirection="row"
      justifyContent="center"
      paddingY={1}
      marginBottom={1}
    >
      {plugins.map((plugin, index) => {
        const isActive = index === activeTabIndex;

        return (
          <Box
            key={plugin.name}
            paddingX={2}
            paddingY={1}
            marginX={1}
            borderStyle="single"
            borderColor={isActive ? 'blue' : 'gray'}
          >
            <Text
              color={isActive ? 'white' : 'gray'}
              backgroundColor={isActive ? 'blue' : undefined}
              bold={isActive}
            >
              {plugin.name}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
};
