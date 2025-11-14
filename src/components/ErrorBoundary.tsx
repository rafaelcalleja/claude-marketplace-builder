/**
 * ErrorBoundary component for Ink TUI
 * Catches crashes and ensures terminal cleanup
 * T055: User Story 4 - Terminal Compatibility
 */

import React, { Component, ReactNode } from 'react';
import { Box, Text } from 'ink';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

/**
 * Error Boundary Component
 * Catches React errors and prevents terminal from being left in bad state
 * Ink will still handle cleanup automatically when the component unmounts
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Update state so next render shows error UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log error details
    console.error('TUI Error Boundary caught error:');
    console.error('Error:', error.message);
    console.error('Component Stack:', errorInfo.componentStack);

    // Store error info in state
    this.setState({ errorInfo });

    // Ink will handle terminal cleanup automatically when component unmounts
    // We just need to ensure we display the error gracefully
  }

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      // Error UI - display error message before exit
      return (
        <Box flexDirection="column" padding={1}>
          <Box marginBottom={1}>
            <Text color="red" bold>
              ✖ An error occurred in the TUI:
            </Text>
          </Box>
          <Box marginBottom={1}>
            <Text>{this.state.error.message}</Text>
          </Box>
          {this.state.error.stack && (
            <Box marginBottom={1}>
              <Text dimColor>{this.state.error.stack}</Text>
            </Box>
          )}
          <Box>
            <Text dimColor>
              The application will now exit. Terminal state will be restored.
            </Text>
          </Box>
        </Box>
      );
    }

    return this.props.children;
  }
}
