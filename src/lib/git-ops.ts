/**
 * Git Operations
 *
 * Provides git repository operations using simple-git library.
 * Includes cloning, repository validation, and metadata extraction.
 */

import simpleGit, { SimpleGit, SimpleGitProgressEvent } from 'simple-git';
import { existsSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { GitError } from './errors';

/**
 * Repository information extracted from git metadata
 */
export interface RepositoryInfo {
  remoteUrl: string;
  branch: string;
  commit: string;
  isClean: boolean;
}

/**
 * Progress callback for clone operations
 */
export type ProgressCallback = (progress: SimpleGitProgressEvent) => void;

/**
 * Clone a git repository to a target directory with progress reporting
 *
 * @param repoUrl - Git repository URL (https, git, or ssh format)
 * @param targetDir - Absolute path where repository should be cloned
 * @param onProgress - Optional callback for progress updates
 * @throws GitError if clone fails or URL is invalid
 */
export async function cloneRepository(
  repoUrl: string,
  targetDir: string,
  onProgress?: ProgressCallback
): Promise<void> {
  try {
    // Validate URL format
    if (!isValidGitUrl(repoUrl)) {
      throw new GitError(
        `Invalid git URL format: ${repoUrl}. ` +
        `Expected https://, git://, or ssh format (git@...)`
      );
    }

    // Check if target directory already exists
    if (existsSync(targetDir)) {
      throw new GitError(
        `Target directory already exists: ${targetDir}. ` +
        `Remove it first or choose a different location.`
      );
    }

    const git: SimpleGit = simpleGit();

    // Configure progress reporting if callback provided
    if (onProgress) {
      git.outputHandler((_command, _stdout, stderr) => {
        // Parse git progress from stderr (git outputs progress there)
        stderr.on('data', (buffer: Buffer) => {
          const text = buffer.toString('utf-8');
          // Git progress format: "Receiving objects:  50% (25/50)"
          const match = text.match(/(\w+\s+\w+):\s+(\d+)%\s+\((\d+)\/(\d+)\)/);
          if (match) {
            onProgress({
              method: 'clone',
              stage: match[1],
              progress: parseInt(match[2], 10),
              processed: parseInt(match[3], 10),
              total: parseInt(match[4], 10)
            } as SimpleGitProgressEvent);
          }
        });
      });
    }

    console.log(chalk.blue(`Cloning ${repoUrl} ...`));
    await git.clone(repoUrl, targetDir);
    console.log(chalk.green(`✓ Repository cloned to ${targetDir}`));
  } catch (error: unknown) {
    if (error instanceof GitError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new GitError(
      `Failed to clone repository: ${errorMessage}`
    );
  }
}

/**
 * Check if a directory contains a valid git repository
 *
 * @param dirPath - Absolute path to directory
 * @returns true if directory contains .git and is a valid repo
 */
export function isGitRepository(dirPath: string): boolean {
  try {
    const gitDir = join(dirPath, '.git');
    return existsSync(gitDir);
  } catch {
    return false;
  }
}

/**
 * Get repository metadata (remote URL, branch, commit hash)
 *
 * @param repoPath - Absolute path to git repository
 * @returns Repository information object
 * @throws GitError if path is not a git repository
 */
export async function getRepositoryInfo(repoPath: string): Promise<RepositoryInfo> {
  try {
    if (!isGitRepository(repoPath)) {
      throw new GitError(`Not a git repository: ${repoPath}`);
    }

    const git: SimpleGit = simpleGit(repoPath);

    // Get remote URL (origin)
    const remotes = await git.getRemotes(true);
    const origin = remotes.find(r => r.name === 'origin');
    const remoteUrl = origin?.refs.fetch || origin?.refs.push || '';

    // Get current branch
    const branch = await git.revparse(['--abbrev-ref', 'HEAD']);

    // Get latest commit hash
    const commit = await git.revparse(['HEAD']);

    // Check if working directory is clean
    const status = await git.status();
    const isClean = status.files.length === 0;

    return {
      remoteUrl: remoteUrl.trim(),
      branch: branch.trim(),
      commit: commit.trim(),
      isClean
    };
  } catch (error: unknown) {
    if (error instanceof GitError) {
      throw error;
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new GitError(
      `Failed to get repository info: ${errorMessage}`
    );
  }
}

/**
 * Validate if a string is a valid git URL
 *
 * Supports:
 * - https:// URLs
 * - git:// URLs
 * - ssh URLs (git@...)
 *
 * @param url - String to validate
 * @returns true if URL is valid git format
 */
function isValidGitUrl(url: string): boolean {
  // HTTPS format: https://github.com/user/repo.git
  if (url.startsWith('https://') || url.startsWith('http://')) {
    return true;
  }

  // Git protocol: git://github.com/user/repo.git
  if (url.startsWith('git://')) {
    return true;
  }

  // SSH format: git@github.com:user/repo.git
  if (url.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+:[a-zA-Z0-9._/-]+$/)) {
    return true;
  }

  return false;
}
