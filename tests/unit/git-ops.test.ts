/**
 * Unit Tests: Git Operations
 *
 * Tests for git repository operations including cloning,
 * repository validation, and metadata extraction.
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { cloneRepository, isGitRepository, getRepositoryInfo } from '../../src/lib/git-ops';
import { GitError } from '../../src/lib/errors';
import { existsSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import type { SimpleGit } from 'simple-git';

// Mock chalk to avoid ESM issues
jest.mock('chalk', () => {
  const chalkMock = {
    blue: jest.fn((str: string) => str),
    green: jest.fn((str: string) => str),
    red: jest.fn((str: string) => str),
    yellow: jest.fn((str: string) => str),
  };
  return { default: chalkMock, ...chalkMock };
});

// Mock simple-git
jest.mock('simple-git');
import simpleGit from 'simple-git';

const mockSimpleGit = simpleGit as unknown as jest.MockedFunction<typeof simpleGit>;

describe('Git Operations', () => {
  let testDir: string;

  beforeEach(() => {
    // Create temporary test directory
    testDir = join(tmpdir(), `git-ops-test-${Date.now()}`);
    mkdirSync(testDir, { recursive: true });

    // Reset mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('cloneRepository', () => {
    it('should clone a valid git repository', async () => {
      const targetDir = join(testDir, 'cloned-repo');
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>().mockResolvedValue(undefined);
      const mockOutputHandler = jest.fn();

      mockSimpleGit.mockReturnValue({
        clone: mockClone,
        outputHandler: mockOutputHandler
      } as unknown as SimpleGit);

      await cloneRepository('https://github.com/test/repo.git', targetDir);

      expect(mockClone).toHaveBeenCalledWith('https://github.com/test/repo.git', targetDir);
    });

    it('should throw GitError for invalid URL', async () => {
      await expect(
        cloneRepository('not-a-valid-url', join(testDir, 'target'))
      ).rejects.toThrow(GitError);

      await expect(
        cloneRepository('not-a-valid-url', join(testDir, 'target'))
      ).rejects.toThrow('Invalid git URL format');
    });

    it('should accept https URLs', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>().mockResolvedValue(undefined);
      mockSimpleGit.mockReturnValue({ clone: mockClone, outputHandler: jest.fn() } as unknown as SimpleGit);

      await cloneRepository('https://github.com/user/repo.git', join(testDir, 'https-repo'));
      expect(mockClone).toHaveBeenCalled();
    });

    it('should accept git:// URLs', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>().mockResolvedValue(undefined);
      mockSimpleGit.mockReturnValue({ clone: mockClone, outputHandler: jest.fn() } as unknown as SimpleGit);

      await cloneRepository('git://github.com/user/repo.git', join(testDir, 'git-repo'));
      expect(mockClone).toHaveBeenCalled();
    });

    it('should accept SSH URLs', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>().mockResolvedValue(undefined);
      mockSimpleGit.mockReturnValue({ clone: mockClone, outputHandler: jest.fn() } as unknown as SimpleGit);

      await cloneRepository('git@github.com:user/repo.git', join(testDir, 'ssh-repo'));
      expect(mockClone).toHaveBeenCalled();
    });

    it('should throw GitError if target directory exists', async () => {
      const existingDir = join(testDir, 'existing');
      mkdirSync(existingDir);

      await expect(
        cloneRepository('https://github.com/test/repo.git', existingDir)
      ).rejects.toThrow(GitError);

      await expect(
        cloneRepository('https://github.com/test/repo.git', existingDir)
      ).rejects.toThrow('Target directory already exists');
    });

    it('should handle clone errors gracefully', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<never>>().mockRejectedValue(new Error('Network error'));
      mockSimpleGit.mockReturnValue({ clone: mockClone, outputHandler: jest.fn() } as unknown as SimpleGit);

      await expect(
        cloneRepository('https://github.com/test/repo.git', join(testDir, 'error-repo'))
      ).rejects.toThrow(GitError);

      await expect(
        cloneRepository('https://github.com/test/repo.git', join(testDir, 'error-repo'))
      ).rejects.toThrow('Failed to clone repository');
    });

    it('should call progress callback if provided', async () => {
      const mockClone = jest.fn<(repo: string, localPath: string) => Promise<void>>().mockResolvedValue(undefined);
      const mockOutputHandler = jest.fn((handler: any) => {
        // Simulate progress output on stderr
        const mockStderr = {
          on: jest.fn((event: string, callback: (buffer: Buffer) => void) => {
            if (event === 'data') {
              // Simulate git progress output
              callback(Buffer.from('Receiving objects:  50% (25/50)\n'));
            }
          })
        };
        handler('clone', null, mockStderr);
      });

      mockSimpleGit.mockReturnValue({
        clone: mockClone,
        outputHandler: mockOutputHandler
      } as unknown as SimpleGit);

      const progressCallback = jest.fn();
      await cloneRepository('https://github.com/test/repo.git', join(testDir, 'progress-repo'), progressCallback);

      expect(mockOutputHandler).toHaveBeenCalled();
      expect(progressCallback).toHaveBeenCalled();
    });
  });

  describe('isGitRepository', () => {
    it('should return true for valid git repository', () => {
      const gitDir = join(testDir, '.git');
      mkdirSync(gitDir);

      expect(isGitRepository(testDir)).toBe(true);
    });

    it('should return false for directory without .git', () => {
      expect(isGitRepository(testDir)).toBe(false);
    });

    it('should return false for non-existent directory', () => {
      expect(isGitRepository(join(testDir, 'does-not-exist'))).toBe(false);
    });

    it('should handle errors gracefully', () => {
      // Test with invalid path characters
      expect(isGitRepository('\0invalid')).toBe(false);
    });
  });

  describe('getRepositoryInfo', () => {
    it('should return repository metadata for valid repo', async () => {
      const gitDir = join(testDir, '.git');
      mkdirSync(gitDir);

      const mockGit = {
        getRemotes: jest.fn<() => Promise<Array<{name: string; refs: {fetch: string}}>>>().mockResolvedValue([
          { name: 'origin', refs: { fetch: 'https://github.com/test/repo.git' } }
        ]),
        revparse: jest.fn<(args: string[]) => Promise<string>>()
          .mockResolvedValueOnce('main')
          .mockResolvedValueOnce('abc123'),
        status: jest.fn<() => Promise<{files: any[]}>>().mockResolvedValue({ files: [] })
      };

      mockSimpleGit.mockReturnValue(mockGit as unknown as SimpleGit);

      const info = await getRepositoryInfo(testDir);

      expect(info).toEqual({
        remoteUrl: 'https://github.com/test/repo.git',
        branch: 'main',
        commit: 'abc123',
        isClean: true
      });
    });

    it('should throw GitError for non-git directory', async () => {
      await expect(
        getRepositoryInfo(testDir)
      ).rejects.toThrow(GitError);

      await expect(
        getRepositoryInfo(testDir)
      ).rejects.toThrow('Not a git repository');
    });

    it('should handle missing remote', async () => {
      const gitDir = join(testDir, '.git');
      mkdirSync(gitDir);

      const mockGit = {
        getRemotes: jest.fn<() => Promise<any[]>>().mockResolvedValue([]),
        revparse: jest.fn<(args: string[]) => Promise<string>>()
          .mockResolvedValueOnce('main')
          .mockResolvedValueOnce('abc123'),
        status: jest.fn<() => Promise<{files: any[]}>>().mockResolvedValue({ files: [] })
      };

      mockSimpleGit.mockReturnValue(mockGit as unknown as SimpleGit);

      const info = await getRepositoryInfo(testDir);
      expect(info.remoteUrl).toBe('');
    });

    it('should detect dirty working directory', async () => {
      const gitDir = join(testDir, '.git');
      mkdirSync(gitDir);

      const mockGit = {
        getRemotes: jest.fn<() => Promise<Array<{name: string; refs: {fetch: string}}>>>().mockResolvedValue([
          { name: 'origin', refs: { fetch: 'https://github.com/test/repo.git' } }
        ]),
        revparse: jest.fn<(args: string[]) => Promise<string>>()
          .mockResolvedValueOnce('main')
          .mockResolvedValueOnce('abc123'),
        status: jest.fn<() => Promise<{files: any[]}>>().mockResolvedValue({
          files: [{ path: 'modified.txt', working_dir: 'M' }]
        })
      };

      mockSimpleGit.mockReturnValue(mockGit as unknown as SimpleGit);

      const info = await getRepositoryInfo(testDir);
      expect(info.isClean).toBe(false);
    });

    it('should handle git errors gracefully', async () => {
      const gitDir = join(testDir, '.git');
      mkdirSync(gitDir);

      const mockGit = {
        getRemotes: jest.fn<() => Promise<never>>().mockRejectedValue(new Error('Git error')),
        revparse: jest.fn(),
        status: jest.fn()
      };

      mockSimpleGit.mockReturnValue(mockGit as unknown as SimpleGit);

      await expect(
        getRepositoryInfo(testDir)
      ).rejects.toThrow(GitError);
    });
  });
});
