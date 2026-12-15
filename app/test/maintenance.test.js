import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {copyFile, mkdir, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';

test('Bảo trì phòng trên SQLite đã có lịch', {timeout: 20000}, async (suite) => {
  const root = await mkdtemp(join(tmpdir(), 'room-maintenance-'));
  let server;
  let db;
  let baseUrl;

  async function stopServer() {
    if (server && server.exitCode === null && server.signalCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
  }

  suite.after(async () => {
    await stopServer();
    db?.close();
    await rm(root, {recursive: true, force: true});
  });

  await mkdir(join(root, 'server'));
  for (const file of ['server/index.js', 'server/db.js', 'package.json']) {
    await copyFile(new URL(`../${file}`, import.meta.url), join(root, file));
  }
  db = new DatabaseSync(join(root, 'server', 'data.db'));
  db.exec(await readFile(new URL('./fixtures/legacy.sql', import.meta.url), 'utf8'));
  const bookings = () => db.prepare('SELECT * FROM bookings ORDER BY id').all();
  const rooms = () => db.prepare('SELECT * FROM rooms ORDER BY id').all();
  const beforeBookings = bookings();
  const beforeRooms = rooms();
  assert.equal(db.prepare("SELECT name FROM sqlite_master WHERE name = 'room_maintenance'").get(), undefined);

  async function startServer() {
    server = spawn(process.execPath, ['server/index.js'], {
      cwd: root,
      env: {...process.env, PORT: '0'},
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    baseUrl = await new Promise((resolve, reject) => {
      let output = '';
      server.stdout.on('data', (chunk) => {
        output += chunk;
        const match = output.match(/API: (http:\/\/localhost:\d+)\r?\n/);
        if (match) resolve(match[1]);
      });
      server.once('error', reject);
      server.once('exit', (code) => reject(new Error(`API đã thoát với mã ${code}`)));
    });
  }

  const call = async (route, method = 'GET', body) => {
    const response = await fetch(`${baseUrl}/api/${route}`, {
      method,
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(body),
    });
    return {status: response.status, body: await response.json()};
  };
  const period = (roomId, startDate, endDate) => call('maintenance', 'POST', {roomId, startDate, endDate});
  const reserve = (roomId, date, startTime = '16:00', endTime = '17:00') => call('bookings', 'POST', {
    roomId, date, startTime, endTime, owner: 'Nam', title: 'Ca kiểm thử',
  });
  const move = (id) => call(`bookings/${id}/reschedule`, 'PATCH', {startTime: '10:00', endTime: '11:00'});
  const cancelPeriod = (id) => call(`maintenance/${id}/cancel`, 'PATCH');

  await startServer();
  let createdId;

  await suite.test('Migration và tạo đợt giữ nguyên từng dòng SQLite', async () => {
    assert.deepEqual(bookings(), beforeBookings);
    assert.deepEqual(rooms(), beforeRooms);
    const before = (await call('bookings')).body;
    assert.deepEqual(before.map(({id, underMaintenance}) => [id, underMaintenance]).sort(), [[1, 0], [2, 0], [3, 0]]);
    const created = await period(1, '2026-12-14', '2026-12-16');
    assert.equal(created.status, 201);
    createdId = created.body.id;
    assert.deepEqual(bookings(), beforeBookings);
    assert.deepEqual(rooms(), beforeRooms);
    const after = (await call('bookings')).body;
    assert.deepEqual(after.map(({id, underMaintenance}) => [id, underMaintenance]).sort(), [[1, 1], [2, 0], [3, 0]]);
  });

  await suite.test('Máy chủ chặn đặt ngày đầu, giữa, cuối, và đổi giờ không làm đổi dòng', async () => {
    for (const date of ['2026-12-14', '2026-12-15', '2026-12-16']) {
      const attempt = await reserve('1', date);
      assert.equal(attempt.status, 409);
      assert.match(attempt.body.error, /bảo trì/);
    }
    assert.equal((await reserve(1, '2026-12-014')).status, 400);
    const attempt = await move(1);
    assert.equal(attempt.status, 409);
    assert.match(attempt.body.error, /bảo trì/);
    assert.deepEqual(bookings(), beforeBookings);
  });

  await suite.test('Khởi động lại API vẫn có đợt, cảnh báo và hàng SQLite gốc', async () => {
    await stopServer();
    await startServer();
    const listed = await call('maintenance');
    assert.deepEqual(listed.body.map(({id, cancelledAt}) => [id, cancelledAt]), [[createdId, null]]);
    const affected = (await call('bookings?owner=Nam')).body.find(({id}) => id === 1);
    assert.equal(affected.underMaintenance, 1);
    assert.deepEqual(bookings(), beforeBookings);
  });

  await suite.test('Hủy mềm đợt, giữ lịch gốc và tiếp tục áp dụng chặn trùng lịch', async () => {
    assert.equal((await cancelPeriod(createdId)).status, 200);
    assert.equal((await cancelPeriod(createdId)).status, 404);
    assert.equal((await cancelPeriod(999)).status, 404);
    const [saved] = (await call('maintenance')).body;
    assert.equal(saved.id, createdId);
    assert.match(saved.cancelledAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.deepEqual(bookings(), beforeBookings);
    const affected = (await call('bookings?owner=Nam')).body.find(({id}) => id === 1);
    assert.equal(affected.underMaintenance, 0);
    const conflict = await reserve(1, '2026-12-14', '09:30', '10:30');
    assert.equal(conflict.status, 409);
    assert.match(conflict.body.error, /đã có người đặt/);
    assert.equal((await reserve(1, '2026-12-14')).status, 201);
  });

  await suite.test('Ngày hợp lệ, trùng đợt, đợt một ngày và ngoài phạm vi', async () => {
    assert.equal((await period(1, '2026-02-29', '2026-03-01')).status, 400);
    assert.equal((await period(1, '2026-12-17', '2026-12-16')).status, 400);
    assert.equal((await period(999, '2026-12-15', '2026-12-15')).status, 404);
    assert.equal((await period(1, '2026-12-15', '2026-12-15')).status, 201);
    assert.equal((await period(1, '2026-12-15', '2026-12-16')).status, 409);
    assert.equal((await period(2, '2026-12-15', '2026-12-15')).status, 201);
    assert.equal((await reserve(1, '2026-12-15')).status, 409);
    assert.equal((await reserve(1, '2026-12-16')).status, 201);
    assert.equal((await reserve(3, '2026-12-15')).status, 201);
    assert.equal((await move(2)).status, 200);
  });

  await suite.test('Người đặt vẫn hủy mềm được lịch trong thời gian bảo trì', async () => {
    assert.equal((await reserve(3, '2026-12-17')).status, 201);
    assert.equal((await period(3, '2026-12-17', '2026-12-17')).status, 201);
    const active = (await call('bookings?owner=Nam')).body.find(({date}) => date === '2026-12-17');
    assert.equal(active.underMaintenance, 1);
    assert.equal((await call(`bookings/${active.id}/cancel`, 'PATCH')).status, 200);
    const stored = bookings().find(({id}) => id === active.id);
    assert.ok(stored.cancelled_at);
    assert.equal((await call('bookings?owner=Nam')).body.some(({id}) => id === active.id), false);
  });
});
