CREATE TABLE rooms (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL
);
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), owner TEXT NOT NULL,
  title TEXT NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
  cancelled_at TEXT
);
INSERT INTO rooms VALUES (1, 'Phòng Sen', 6), (2, 'Phòng Trúc', 10), (3, 'Phòng Mai', 20);
INSERT INTO bookings VALUES
  (1, 1, 'Nam', 'Họp nhóm tuần', '2026-12-14', '09:00', '10:00', NULL),
  (2, 3, 'Nam', 'Demo cho khách', '2026-12-15', '14:00', '15:30', NULL),
  (3, 2, 'Hà', 'Phỏng vấn', '2026-12-14', '13:30', '14:30', NULL),
  (4, 1, 'Nam', 'Lịch đã hủy', '2026-12-14', '11:00', '12:00', '2026-12-12T01:00:00Z');
