import axios from 'axios';
import { getApiBaseUrl } from './apiBaseUrl.js';

export async function verifyBasicAuth(basicHeader) {
  const client = axios.create({
    baseURL: getApiBaseUrl(),
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // backend has `/api/test` => baseURL `/api` + `/test`
  const { data } = await client.get('/test', {
    headers: { Authorization: basicHeader },
  });

  return data;
}

