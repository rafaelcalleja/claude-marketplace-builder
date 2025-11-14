/**
 * StatusBar component for Ink TUI
 * Displays title and keyboard help text at top of screen
 * T057: Supports color degradation for terminals without 256-color support
 */

import React from 'react';
import { Box, Text } from 'ink';
import { colors } from '../lib/color-support';

export interface StatusBarProps {
  title: string;
  helpText: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({ title, helpText }) => {
  return (
    <>
      {/* Title bar - uses color degradation */}
      <Box justifyContent="center" paddingY={1}>
        <Text bold color={colors.titleColor} backgroundColor={colors.titleBg}>
          {title}
        </Text>
      </Box>

      {/* Help text - uses color degradation */}
      <Box paddingY={1}>
        <Text color={colors.helpText}>{helpText}</Text>
      </Box>
    </>
  );
};
