import { performance } from 'node:perf_hooks';
import fs from 'node:fs';
import mysql from '../backend/node_modules/mysql2/promise.js';

const API_BASE = process.env.PERF_API_URL || 'http://127.0.0.1:4001';
const OUT_JSON = '/home/ermi/gym_managment/08_Security_Performance_Testing/perf_results.json';

function stats(latencies) {
  const sorted = [...latencies].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const p = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return {
    count: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number((sum / sorted.length).toFixed(2)),
    p50Ms: Number(p(0.5).toFixed(2)),
    p95Ms: Number(p(0.95).toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

async function benchEndpoint(name, method, url, headers = {}, body = null, iterations = 30) {
  const latencies = [];
  let errors = 0;
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    const res = await fetch(`${API_BASE}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    await res.text();
    const dt = performance.now() - t0;
    latencies.push(dt);
    if (res.status >= 500 || res.status >= 400) errors++;
  }
  return { name, method, url, iterations, errors, ...stats(latencies) };
}

async function run() {
  const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'qaowner@owner.app', password: 'QaTest!123' }),
  });
  const loginData = await loginRes.json();
  const ownerTok = loginData.accessToken;
  if (!ownerTok) throw new Error('Failed to authenticate QA_OWNER for perf benchmark');

  const memLoginRes = await fetch(`${API_BASE}/api/auth/member/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'qamember1@member.app', password: 'QaTest!123' }),
  });
  const memTok = (await memLoginRes.json()).accessToken;

  const endpoints = [];
  endpoints.push(await benchEndpoint('Health Check', 'GET', '/health', {}, null, 50));
  endpoints.push(
    await benchEndpoint(
      'Staff Login (bcrypt + JWT)',
      'POST',
      '/api/auth/login',
      {},
      { email: 'qaowner@owner.app', password: 'QaTest!123' },
      15
    )
  );
  endpoints.push(await benchEndpoint('List Members', 'GET', '/api/members', { Authorization: `Bearer ${ownerTok}` }, null, 30));
  endpoints.push(await benchEndpoint('List Schedules', 'GET', '/api/schedules', { Authorization: `Bearer ${ownerTok}` }, null, 30));
  endpoints.push(await benchEndpoint('Exercise Library (171 rows)', 'GET', '/api/exercises', { Authorization: `Bearer ${ownerTok}` }, null, 30));
  endpoints.push(await benchEndpoint('Revenue Report (monthly)', 'GET', '/api/memberships/reports/revenue?period=monthly', { Authorization: `Bearer ${ownerTok}` }, null, 25));
  endpoints.push(await benchEndpoint('Member Class Sessions', 'GET', '/api/class-bookings/sessions', { Authorization: `Bearer ${memTok}` }, null, 25));

  // 20-way Concurrent Burst
  const burstLatencies = [];
  let burstErrors = 0;
  const tBurstStart = performance.now();
  await Promise.all(
    Array.from({ length: 20 }, (_, idx) => {
      const target = idx % 2 === 0 ? '/api/members' : '/api/exercises';
      const t0 = performance.now();
      return fetch(`${API_BASE}${target}`, { headers: { Authorization: `Bearer ${ownerTok}` } })
        .then(async (r) => {
          await r.text();
          burstLatencies.push(performance.now() - t0);
          if (r.status >= 400) burstErrors++;
        })
        .catch(() => {
          burstErrors++;
        });
    })
  );
  const burstTotalMs = Number((performance.now() - tBurstStart).toFixed(2));
  const concurrency = {
    concurrentRequests: 20,
    totalWallTimeMs: burstTotalMs,
    throughputReqPerSec: Number(((20 / burstTotalMs) * 1000).toFixed(2)),
    errors: burstErrors,
    ...stats(burstLatencies),
  };

  // Direct MySQL query latency on port 3307
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3307,
    user: 'qa_user',
    password: 'qa_pass_3307',
    database: 'mygym_qa_test',
  });
  const dbLatencies = [];
  for (let i = 0; i < 30; i++) {
    const t0 = performance.now();
    await conn.query(
      `SELECT m.id, m.first_name, b.name AS branch_name FROM members m JOIN branches b ON b.id = m.branch_id`
    );
    dbLatencies.push(performance.now() - t0);
  }
  await conn.end();
  const dbBench = { query: 'Members + Branches JOIN (30 runs)', ...stats(dbLatencies) };

  const memoryMb = Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(2));
  const report = {
    timestamp: new Date().toISOString(),
    apiBase: API_BASE,
    endpoints,
    concurrency,
    dbBench,
    benchmarkProcessRssMb: memoryMb,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
