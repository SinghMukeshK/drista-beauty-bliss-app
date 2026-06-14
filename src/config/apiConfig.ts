import { Platform } from 'react-native';

const localhost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL = `http://${localhost}:3000/v1`;
export const TENANT_ID = '5bf64b35-e575-4a2c-98a6-248d1b1e4879';
