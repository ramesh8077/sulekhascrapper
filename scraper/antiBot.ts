import { CONFIG } from '../config';
import { sleep} from '../lib/utils';
import axios from 'axios';

/**
 * [SC-2] Anti-Bot Engine with 3-layer fallback.
 */

const USER_AGENTS = [ 
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) Gecko/20100101 Firefox/122.0",
];

let freeProxyPool: string[] = [];

/**
 * Layer 1: Smart delay and session rotation.
 */
export async function getSmartDelay(requestCount: number): Promise<void> {
  let delay = Math.random() * 3500 + 3500; // Base 3.5s - 7s

  if (requestCount % 100 === 0 && requestCount > 0) {
    console.log('Taking a long break (3-6 minutes)...');
    delay += Math.random() * 180000 + 180000;
  } else if (requestCount % 20 === 0 && requestCount > 0) {
    console.log('Taking a medium break (15-35 seconds)...');
    delay += Math.random() * 20000 + 15000;
  }

  await sleep(delay);
}

/**
 * Layer 2: Tor Network Rotation.
 * Requires Tor running with ControlPort 9051.
 */
export async function rotateTorCircuit(): Promise<boolean> {
  return new Promise((resolve) => {
    const net = require('net');
    const client = net.createConnection({ port: CONFIG.SCRAPER.torControlPort }, () => {
      client.write('AUTHENTICATE ""\r\nSIGNAL NEWNYM\r\nQUIT\r\n');
    });

    client.on('data', (data: Buffer) => {
      if (data.toString().includes('250')) {
        console.log('✅ Tor circuit rotated');
        client.end();
        resolve(true);
      }
    });

    client.on('error', () => {
      console.warn('⚠️ Tor rotation failed. Tor might not be running.');
      resolve(false);
    });

    setTimeout(() => {
      if (!client.destroyed) client.destroy();
      resolve(false);
    }, 5000);
  });
}

/**
 * Layer 3: Free Proxy Management.
 */
export async function refreshProxyPool(): Promise<void> {
  const sources = [
    "https://api.proxyscrape.com/v2/?request=getproxies&protocol=http&timeout=10000&country=all&ssl=all&anonymity=all",
    "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/http.txt",
    "https://raw.githubusercontent.com/clarketm/proxy-list/master/proxy-list-raw.txt"
  ];

  console.log('Refreshing free proxy pool...');
  const newPool: string[] = [];

  for (const url of sources) {
    try {
      const resp = await axios.get(url, { timeout: 10000 });
      const lines = resp.data.split('\n');
      lines.forEach((l: string) => {
        if (l.trim()) newPool.push(l.trim());
      });
    } catch (e) {
      console.warn(`Failed to fetch proxies from ${url}`);
    }
  }

  // Validate a small sample
  const sample = newPool.slice(0, 50);
  const validated: string[] = [];
  
  await Promise.allSettled(sample.map(async (p) => {
    try {
      const endpoint = CONFIG.SCRAPER.ipCheckEndpoints[0];
      await axios.get(endpoint, { 
        proxy: { host: p.split(':')[0], port: parseInt(p.split(':')[1]) },
        timeout: 5000 
      });
      validated.push(p);
    } catch (e) {}
  }));

  freeProxyPool = validated;
  console.log(`✅ Proxy pool refreshed. ${validated.length} proxies ready.`);
}

export function getProxy(): string | null {
  if (freeProxyPool.length > 0) {
    return freeProxyPool[Math.floor(Math.random() * freeProxyPool.length)];
  }
  return null;
}

export function getUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}
