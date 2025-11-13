import { promises as fs } from 'fs';
import { FilesystemError } from './errors';

/**
 * Atomically write data to a file using temp file + rename pattern
 * Prevents partial writes and corruption on interruption
 *
 * @param path Target file path
 * @param data Data to write
 */
export async function atomicWrite(path: string, data: string): Promise<void> {
  const tempPath = `${path}.tmp`;

  try {
    // Write to temporary file first
    await fs.writeFile(tempPath, data, 'utf-8');

    // Atomic rename (POSIX systems)
    try {
      await fs.rename(tempPath, path);
    } catch (renameError: any) {
      // Windows fallback: copy + delete
      if (renameError.code === 'EPERM' || renameError.code === 'EACCES') {
        const tempData = await fs.readFile(tempPath, 'utf-8');
        await fs.writeFile(path, tempData, 'utf-8');
        await fs.unlink(tempPath);
      } else {
        throw renameError;
      }
    }
  } catch (error: any) {
    // Cleanup temp file on any error
    try {
      await fs.unlink(tempPath);
    } catch {
      // Ignore cleanup errors
    }

    throw new FilesystemError(
      `Failed to write file atomically: ${error.message}`,
      error.code
    );
  }
}

/**
 * Ensure directory exists, creating it recursively if needed
 * Handles EEXIST gracefully (idempotent operation)
 *
 * @param dir Directory path to ensure
 */
export async function ensureDir(dir: string): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') {
      throw new FilesystemError(
        `Failed to create directory: ${error.message}`,
        error.code
      );
    }
  }
}

/**
 * Read and parse JSON file
 *
 * @param path File path to read
 * @returns Parsed JSON object
 */
export async function readJSON<T = any>(path: string): Promise<T> {
  try {
    const content = await fs.readFile(path, 'utf-8');
    return JSON.parse(content) as T;
  } catch (error: any) {
    if (error instanceof SyntaxError) {
      throw new FilesystemError(
        `Malformed JSON in file ${path}: ${error.message}`,
        'INVALID_JSON'
      );
    }
    throw new FilesystemError(
      `Failed to read JSON file: ${error.message}`,
      error.code
    );
  }
}

/**
 * Write object to JSON file with pretty formatting
 * Uses atomicWrite for safety
 *
 * @param path File path to write
 * @param data Object to serialize
 */
export async function writeJSON(path: string, data: any): Promise<void> {
  try {
    const content = JSON.stringify(data, null, 2);
    await atomicWrite(path, content);
  } catch (error: any) {
    if (!(error instanceof FilesystemError)) {
      throw new FilesystemError(
        `Failed to write JSON file: ${error.message}`,
        error.code
      );
    }
    throw error;
  }
}

/**
 * Recursively copy a directory and its contents
 *
 * @param src Source directory path
 * @param dest Destination directory path
 */
export async function copyDirectory(src: string, dest: string): Promise<void> {
  try {
    // Ensure destination directory exists
    await ensureDir(dest);

    // Read source directory
    const entries = await fs.readdir(src, { withFileTypes: true });

    // Copy each entry
    for (const entry of entries) {
      const srcPath = `${src}/${entry.name}`;
      const destPath = `${dest}/${entry.name}`;

      if (entry.isDirectory()) {
        // Recursively copy subdirectory
        await copyDirectory(srcPath, destPath);
      } else {
        // Copy file
        await fs.copyFile(srcPath, destPath);
      }
    }
  } catch (error: any) {
    throw new FilesystemError(
      `Failed to copy directory: ${error.message}`,
      error.code
    );
  }
}
