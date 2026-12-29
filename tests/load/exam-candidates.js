import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const base = (__ENV.BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
const loginTrend = new Trend('iqa_login_duration');
const examListTrend = new Trend('iqa_exam_list_duration');

export const options = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '3m', target: 200 },
    { duration: '5m', target: 500 },
    { duration: '3m', target: 500 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500', 'p(99)<3000'],
    iqa_login_duration: ['p(95)<2000'],
    iqa_exam_list_duration: ['p(95)<1000'],
  },
};

let token;
export default function () {
  if (!token) {
    const prefix = __ENV.K6_USERNAME_PREFIX;
    const username = prefix ? `${prefix}${__VU}` : __ENV.K6_USERNAME;
    const password = __ENV.K6_PASSWORD;
    if (!username || !password) throw new Error('Set K6_USERNAME + K6_PASSWORD or K6_USERNAME_PREFIX + K6_PASSWORD');
    const login = http.post(`${base}/api/v1/auth/login`, JSON.stringify({ username, password }), {
      headers: { 'Content-Type': 'application/json' }, tags: { name: 'candidate_login' },
    });
    loginTrend.add(login.timings.duration);
    const ok = check(login, { 'candidate login succeeded': (r) => r.status === 201 || r.status === 200 });
    if (!ok) return;
    token = login.json('accessToken');
    if (!token) return;
  }

  const exams = http.get(`${base}/api/v1/exams`, {
    headers: { Authorization: `Bearer ${token}` }, tags: { name: 'candidate_exam_list' },
  });
  examListTrend.add(exams.timings.duration);
  check(exams, { 'published exam list returned': (r) => r.status === 200 && Array.isArray(r.json()) });
  sleep(1);
}
