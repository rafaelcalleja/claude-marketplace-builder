import {
  CuratorError,
  RegistryError,
  GitError,
  FilesystemError,
  DiscoveryError,
} from '../../src/lib/errors';

describe('Error Hierarchy', () => {
  describe('CuratorError', () => {
    it('should create error with message', () => {
      const error = new CuratorError('Test error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(CuratorError);
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('CuratorError');
    });

    it('should create error with message and code', () => {
      const error = new CuratorError('Test error', 'TEST_CODE');
      expect(error.code).toBe('TEST_CODE');
    });

    it('should have stack trace', () => {
      const error = new CuratorError('Test error');
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('CuratorError');
    });
  });

  describe('RegistryError', () => {
    it('should be instanceof CuratorError', () => {
      const error = new RegistryError('Registry error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(CuratorError);
      expect(error).toBeInstanceOf(RegistryError);
    });

    it('should have correct name', () => {
      const error = new RegistryError('Registry error');
      expect(error.name).toBe('RegistryError');
    });
  });

  describe('GitError', () => {
    it('should be instanceof CuratorError', () => {
      const error = new GitError('Git error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(CuratorError);
      expect(error).toBeInstanceOf(GitError);
    });

    it('should have correct name', () => {
      const error = new GitError('Git error');
      expect(error.name).toBe('GitError');
    });
  });

  describe('FilesystemError', () => {
    it('should be instanceof CuratorError', () => {
      const error = new FilesystemError('Filesystem error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(CuratorError);
      expect(error).toBeInstanceOf(FilesystemError);
    });

    it('should have correct name', () => {
      const error = new FilesystemError('Filesystem error');
      expect(error.name).toBe('FilesystemError');
    });
  });

  describe('DiscoveryError', () => {
    it('should be instanceof CuratorError', () => {
      const error = new DiscoveryError('Discovery error');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(CuratorError);
      expect(error).toBeInstanceOf(DiscoveryError);
    });

    it('should have correct name', () => {
      const error = new DiscoveryError('Discovery error');
      expect(error.name).toBe('DiscoveryError');
    });

    it('should preserve error code', () => {
      const error = new DiscoveryError('Discovery error', 'ENOENT');
      expect(error.code).toBe('ENOENT');
    });
  });

  describe('instanceof checks', () => {
    it('should allow type narrowing with instanceof', () => {
      const error: CuratorError = new RegistryError('Test');

      if (error instanceof RegistryError) {
        expect(error.name).toBe('RegistryError');
      } else {
        fail('Should be RegistryError');
      }
    });

    it('should differentiate between error types', () => {
      const registryError = new RegistryError('Registry');
      const gitError = new GitError('Git');

      expect(registryError instanceof RegistryError).toBe(true);
      expect(registryError instanceof GitError).toBe(false);

      expect(gitError instanceof GitError).toBe(true);
      expect(gitError instanceof RegistryError).toBe(false);
    });
  });
});
