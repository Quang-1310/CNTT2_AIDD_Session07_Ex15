import {createServer} from 'node:http';
import {db} from './db.js';

const send = (response, status, body) => {
  response.writeHead(status, {'content-type': 'application/json; charset=utf-8'});
  response.end(JSON.stringify(body));
};

const readJson = async (request) => {
  let raw = '';
  for await (const chunk of request) raw += chunk;
  return JSON.parse(raw);
};

const BOOKING_SELECT = `
  SELECT b.id, b.room_id AS roomId, r.name AS roomName, b.owner, b.title,
         b.date, b.start_time AS startTime, b.end_time AS endTime,
         EXISTS (
           SELECT 1 FROM room_maintenance m
           WHERE m.room_id = b.room_id AND m.cancelled_at IS NULL
             AND b.date BETWEEN m.start_date AND m.end_date
         ) AS underMaintenance
  FROM bookings b
  JOIN rooms r ON r.id = b.room_id
`;

const MAINTENANCE_MESSAGE = 'Phòng đang bảo trì trong ngày đã chọn';

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return date.getUTCFullYear() > 0 && date.toISOString().slice(0, 10) === value;
}

function positiveId(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function hasMaintenance(roomId, date) {
  return db.prepare(`
    SELECT 1 FROM room_maintenance
    WHERE room_id = ? AND cancelled_at IS NULL AND ? BETWEEN start_date AND end_date
  `).get(roomId, date);
}

function write(response, operation) {
  let result;
  try {
    db.exec('BEGIN IMMEDIATE');
    try {
      result = operation();
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error(error);
    return send(response, 500, {error: 'Không thể lưu thay đổi. Vui lòng thử lại.'});
  }
  return send(response, ...result);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (request.method === 'GET' && url.pathname === '/api/rooms') {
    return send(response, 200, db.prepare('SELECT * FROM rooms').all());
  }
  if (url.pathname === '/api/maintenance') {
    if (request.method === 'GET') {
      const periods = db.prepare(`
        SELECT m.id, m.room_id AS roomId, r.name AS roomName,
               m.start_date AS startDate, m.end_date AS endDate, m.cancelled_at AS cancelledAt
        FROM room_maintenance m JOIN rooms r ON r.id = m.room_id
        ORDER BY m.start_date, m.id
      `).all();
      return send(response, 200, periods);
    }
    if (request.method === 'POST') {
      let body;
      try {
        body = await readJson(request);
      } catch {
        return send(response, 400, {error: 'Thông tin bảo trì chưa hợp lệ'});
      }
      const roomId = positiveId(body?.roomId);
      const {startDate, endDate} = body || {};
      if (!roomId || !isCalendarDate(startDate) || !isCalendarDate(endDate) || startDate > endDate) {
        return send(response, 400, {error: 'Chọn phòng và khoảng ngày bảo trì hợp lệ'});
      }
      return write(response, () => {
        if (!db.prepare('SELECT 1 FROM rooms WHERE id = ?').get(roomId)) {
          return [404, {error: 'Không tìm thấy phòng'}];
        }
        const overlap = db.prepare(`
          SELECT 1 FROM room_maintenance
          WHERE room_id = ? AND cancelled_at IS NULL AND start_date <= ? AND end_date >= ?
        `).get(roomId, endDate, startDate);
        if (overlap) return [409, {error: 'Phòng đã có đợt bảo trì trùng ngày'}];
        const result = db.prepare(`
          INSERT INTO room_maintenance (room_id, start_date, end_date) VALUES (?, ?, ?)
        `).run(roomId, startDate, endDate);
        return [201, {id: Number(result.lastInsertRowid)}];
      });
    }
  }
  const maintenanceCancel = url.pathname.match(/^\/api\/maintenance\/(\d+)\/cancel$/);
  if (request.method === 'PATCH' && maintenanceCancel) {
    const id = positiveId(maintenanceCancel[1]);
    if (!id) return send(response, 404, {error: 'Không tìm thấy đợt bảo trì chưa hủy'});
    return write(response, () => {
      const result = db.prepare(`
        UPDATE room_maintenance SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL
      `).run(new Date().toISOString(), id);
      if (result.changes === 0) return [404, {error: 'Không tìm thấy đợt bảo trì chưa hủy'}];
      return [200, {ok: true}];
    });
  }
  if (request.method === 'GET' && url.pathname === '/api/bookings') {
    const owner = url.searchParams.get('owner');
    const baseQuery = `${BOOKING_SELECT} WHERE b.cancelled_at IS NULL`;
    const rows = owner
      ? db.prepare(`${baseQuery} AND b.owner = ? ORDER BY b.date ASC, b.start_time ASC`).all(owner)
      : db.prepare(`${baseQuery} ORDER BY b.date ASC, b.start_time ASC`).all();
    return send(response, 200, rows);
  }
  if (request.method === 'POST' && url.pathname === '/api/bookings') {
    let body;
    try {
      body = await readJson(request);
    } catch {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    const roomId = positiveId(body?.roomId);
    const {owner, title, date, startTime, endTime} = body || {};
    if (!roomId || !owner || !title || !isCalendarDate(date) || !startTime || !endTime || endTime <= startTime) {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    return write(response, () => {
      if (hasMaintenance(roomId, date)) return [409, {error: MAINTENANCE_MESSAGE}];
      const clash = db
        .prepare('SELECT id FROM bookings WHERE room_id = ? AND date = ? AND cancelled_at IS NULL AND start_time < ? AND end_time > ?')
        .get(roomId, date, endTime, startTime);
      if (clash) return [409, {error: 'Phòng đã có người đặt trong giờ này'}];
      db.prepare('INSERT INTO bookings (room_id, owner, title, date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)').run(
        roomId, owner, title, date, startTime, endTime,
      );
      return [201, {ok: true}];
    });
  }
  const cancelMatch = url.pathname.match(/^\/api\/bookings\/(\d+)\/cancel$/);
  if (request.method === 'PATCH' && cancelMatch) {
    const id = Number(cancelMatch[1]);
    const result = db
      .prepare('UPDATE bookings SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL')
      .run(new Date().toISOString(), id);
    if (result.changes === 0) {
      return send(response, 404, {error: 'Không tìm thấy'});
    }
    return send(response, 200, {ok: true});
  }
  const rescheduleMatch = url.pathname.match(/^\/api\/bookings\/(\d+)\/reschedule$/);
  if (request.method === 'PATCH' && rescheduleMatch) {
    const id = Number(rescheduleMatch[1]);
    let body;
    try {
      body = await readJson(request);
    } catch {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    const {startTime, endTime} = body || {};
    if (!startTime || !endTime || endTime <= startTime) {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    return write(response, () => {
      const existing = db
        .prepare('SELECT id, room_id, owner, title, date FROM bookings WHERE id = ? AND cancelled_at IS NULL')
        .get(id);
      if (!existing) return [404, {error: 'Không tìm thấy'}];
      if (hasMaintenance(existing.room_id, existing.date)) return [409, {error: MAINTENANCE_MESSAGE}];
      const clash = db
        .prepare('SELECT id FROM bookings WHERE room_id = ? AND date = ? AND cancelled_at IS NULL AND id != ? AND start_time < ? AND end_time > ?')
        .get(existing.room_id, existing.date, id, endTime, startTime);
      if (clash) return [409, {error: 'Phòng đã có người đặt trong giờ này'}];
      db.prepare('UPDATE bookings SET cancelled_at = ? WHERE id = ?').run(new Date().toISOString(), id);
      const inserted = db
        .prepare('INSERT INTO bookings (room_id, owner, title, date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)')
        .run(existing.room_id, existing.owner, existing.title, existing.date, startTime, endTime);
      const booking = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(inserted.lastInsertRowid);
      return [200, {ok: true, booking}];
    });
  }
  return send(response, 404, {error: 'Không tìm thấy'});
});

server.listen(Number(process.env.PORT ?? 5191), () => {
  console.log(`API: http://localhost:${server.address().port}`);
});
