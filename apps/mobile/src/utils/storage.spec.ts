import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import Storage from './storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const setPlatform = (os: typeof Platform.OS) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};

describe('Storage', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    setPlatform(originalOS);
    jest.clearAllMocks();
  });

  describe('on native', () => {
    beforeEach(() => setPlatform('ios'));

    it('should write to SecureStore', async () => {
      await Storage.setItem('key', 'value');

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('key', 'value');
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should read from SecureStore', async () => {
      jest.mocked(SecureStore.getItemAsync).mockResolvedValue('value');

      await expect(Storage.getItem('key')).resolves.toBe('value');
      expect(AsyncStorage.getItem).not.toHaveBeenCalled();
    });

    it('should delete from SecureStore', async () => {
      await Storage.deleteItem('key');

      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('key');
      expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
    });
  });

  describe('on web', () => {
    beforeEach(() => setPlatform('web'));

    it('should write to AsyncStorage', async () => {
      await Storage.setItem('key', 'value');

      expect(AsyncStorage.setItem).toHaveBeenCalledWith('key', 'value');
      expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    });

    it('should read from AsyncStorage', async () => {
      jest.mocked(AsyncStorage.getItem).mockResolvedValue('value');

      await expect(Storage.getItem('key')).resolves.toBe('value');
      expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
    });

    it('should delete from AsyncStorage', async () => {
      await Storage.deleteItem('key');

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('key');
      expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
    });
  });
});
