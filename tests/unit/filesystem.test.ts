import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  atomicWrite,
  ensureDir,
  readJSON,
  writeJSON,
} from '../../src/lib/filesystem';
import { FilesystemError } from '../../src/lib/errors';

describe('Filesystem Utilities', () => {
  let testDir: string;

  beforeEach(async () => {
    // Create unique test directory for each test
    testDir = join(tmpdir(), `curator-test-${Date.now()}-${Math.random()}`);
    await fs.mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    // Cleanup test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('atomicWrite', () => {
    it('should write file atomically', async () => {
      const filePath = join(testDir, 'test.txt');
      const data = 'test content';

      await atomicWrite(filePath, data);

      const content = await fs.readFile(filePath, 'utf-8');
      expect(content).toBe(data);
    });

    it('should not leave temp file after successful write', async () => {
      const filePath = join(testDir, 'test.txt');
      const data = 'test content';

      await atomicWrite(filePath, data);

      const files = await fs.readdir(testDir);
      expect(files).toEqual(['test.txt']);
      expect(files).not.toContain('test.txt.tmp');
    });

    it('should cleanup temp file on error', async () => {
      const invalidPath = join(testDir, 'nonexistent', 'test.txt');

      await expect(atomicWrite(invalidPath, 'data')).rejects.toThrow(
        FilesystemError
      );

      // Verify no .tmp file left behind
      const files = await fs.readdir(testDir);
      expect(files.some((f) => f.endsWith('.tmp'))).toBe(false);
    });

    it('should overwrite existing file', async () => {
      const filePath = join(testDir, 'test.txt');

      await atomicWrite(filePath, 'original');
      await atomicWrite(filePath, 'updated');

      const content = await fs.readFile(filePath, 'utf-8');
      expect(content).toBe('updated');
    });
  });

  describe('ensureDir', () => {
    it('should create directory if not exists', async () => {
      const dirPath = join(testDir, 'newdir');

      await ensureDir(dirPath);

      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });

    it('should create nested directories recursively', async () => {
      const dirPath = join(testDir, 'a', 'b', 'c');

      await ensureDir(dirPath);

      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });

    it('should not throw if directory already exists', async () => {
      const dirPath = join(testDir, 'existing');

      await ensureDir(dirPath);
      await expect(ensureDir(dirPath)).resolves.not.toThrow();

      const stats = await fs.stat(dirPath);
      expect(stats.isDirectory()).toBe(true);
    });

    it('should throw FilesystemError on permission error', async () => {
      // This test may not work on all systems due to permission handling
      // Skip if running as root or on Windows
      if (process.platform === 'win32' || process.getuid?.() === 0) {
        return;
      }

      const readOnlyDir = join(testDir, 'readonly');
      await fs.mkdir(readOnlyDir);
      await fs.chmod(readOnlyDir, 0o444); // Read-only

      const nestedDir = join(readOnlyDir, 'nested');

      await expect(ensureDir(nestedDir)).rejects.toThrow(FilesystemError);

      // Cleanup: restore permissions
      await fs.chmod(readOnlyDir, 0o755);
    });
  });

  describe('readJSON', () => {
    it('should read and parse valid JSON file', async () => {
      const filePath = join(testDir, 'data.json');
      const data = { foo: 'bar', count: 42 };

      await fs.writeFile(filePath, JSON.stringify(data), 'utf-8');

      const result = await readJSON(filePath);
      expect(result).toEqual(data);
    });

    it('should throw FilesystemError on malformed JSON', async () => {
      const filePath = join(testDir, 'invalid.json');
      await fs.writeFile(filePath, '{ invalid json }', 'utf-8');

      await expect(readJSON(filePath)).rejects.toThrow(FilesystemError);
      await expect(readJSON(filePath)).rejects.toThrow(/Malformed JSON/);
    });

    it('should throw FilesystemError on missing file', async () => {
      const filePath = join(testDir, 'nonexistent.json');

      await expect(readJSON(filePath)).rejects.toThrow(FilesystemError);
    });

    it('should parse complex nested JSON', async () => {
      const filePath = join(testDir, 'complex.json');
      const data = {
        version: '1.0',
        plugins: [
          { name: 'plugin1', commands: ['cmd1', 'cmd2'] },
          { name: 'plugin2', agents: ['agent1'] },
        ],
      };

      await fs.writeFile(filePath, JSON.stringify(data), 'utf-8');

      const result = await readJSON(filePath);
      expect(result).toEqual(data);
    });
  });

  describe('writeJSON', () => {
    it('should write object as formatted JSON', async () => {
      const filePath = join(testDir, 'output.json');
      const data = { foo: 'bar', count: 42 };

      await writeJSON(filePath, data);

      const content = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      expect(parsed).toEqual(data);
    });

    it('should use 2-space indentation', async () => {
      const filePath = join(testDir, 'formatted.json');
      const data = { nested: { value: 123 } };

      await writeJSON(filePath, data);

      const content = await fs.readFile(filePath, 'utf-8');
      expect(content).toContain('  "nested"');
      expect(content).toContain('    "value"');
    });

    it('should use atomicWrite for safety', async () => {
      const filePath = join(testDir, 'atomic.json');
      const data = { test: 'data' };

      await writeJSON(filePath, data);

      // Verify no .tmp file left behind
      const files = await fs.readdir(testDir);
      expect(files.some((f) => f.endsWith('.tmp'))).toBe(false);
    });

    it('should handle arrays and complex types', async () => {
      const filePath = join(testDir, 'complex.json');
      const data = {
        array: [1, 2, 3],
        nested: { deep: { value: 'test' } },
        null: null,
        boolean: true,
      };

      await writeJSON(filePath, data);

      const result = await readJSON(filePath);
      expect(result).toEqual(data);
    });
  });
});
