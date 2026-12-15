import {useEffect, useState} from 'react';
import {formatDate} from './format-date.js';

async function request(path, options, fallback) {
  const response = await fetch(`/api/${path}`, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || fallback);
  return result;
}

export default function RoomMaintenance() {
  const [rooms, setRooms] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [roomId, setRoomId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      request('rooms', undefined, 'Không tải được danh sách phòng.'),
      request('maintenance', undefined, 'Không tải được lịch bảo trì.'),
    ]).then(([loadedRooms, loadedPeriods]) => {
      if (!active) return;
      setRooms(loadedRooms);
      setPeriods(loadedPeriods);
      setRoomId(String(loadedRooms[0]?.id ?? ''));
    }).catch(() => {
      if (active) setError('Không tải được dữ liệu bảo trì. Vui lòng tải lại trang.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const changePeriod = async (path, options, success, afterSuccess) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await request(path, options, 'Không thể lưu thay đổi bảo trì.');
      afterSuccess();
      setNotice(success);
      try {
        setPeriods(await request('maintenance', undefined, 'Không tải được lịch bảo trì.'));
      } catch {
        setError('Đã lưu thay đổi. Vui lòng tải lại trang để xem lịch bảo trì.');
      }
    } catch (error) {
      setError(error instanceof TypeError || error instanceof SyntaxError
        ? 'Không thể lưu thay đổi bảo trì. Vui lòng thử lại.'
        : error.message);
    } finally {
      setBusy(false);
    }
  };

  const createPeriod = (event) => {
    event.preventDefault();
    if (busy) return;
    setConfirmingId(null);
    changePeriod('maintenance', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({roomId, startDate, endDate}),
    }, 'Đã tạo đợt bảo trì.', () => {
      setStartDate('');
      setEndDate('');
    });
  };

  const cancelPeriod = (id) => {
    if (busy) return;
    changePeriod(`maintenance/${id}/cancel`, {method: 'PATCH'}, 'Đã hủy đợt bảo trì.', () => {
      setConfirmingId(null);
    });
  };

  if (loading) return <p className="status-text">Đang tải lịch bảo trì...</p>;

  return (
    <section className="maintenance">
      {error && <p className="error-text" role="alert">{error}</p>}
      {notice && <p className="status-text" role="status">{notice}</p>}
      <form onSubmit={createPeriod}>
        <h2>Tạo đợt bảo trì</h2>
        <fieldset disabled={busy || rooms.length === 0}>
          <label>Phòng bảo trì
            <select value={roomId} onChange={(event) => setRoomId(event.target.value)} required>
              {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
          </label>
          <div className="booking-edit-fields">
            <label>Ngày bắt đầu
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
            </label>
            <label>Ngày kết thúc
              <input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} required />
            </label>
          </div>
          <p className="status-text">Áp dụng cả ngày bắt đầu và ngày kết thúc.</p>
          <button type="submit" className="btn-primary">Tạo đợt bảo trì</button>
        </fieldset>
      </form>

      <h2>Lịch sử bảo trì</h2>
      {periods.length === 0 ? <p className="status-text">Chưa có đợt bảo trì nào.</p> : (
        <div className="booking-list">
          {periods.map((period) => (
            <article className="booking-card" key={period.id}>
              <div className="booking-card-main">
                <div>
                  <h3 className="booking-title">{period.roomName}</h3>
                  <p className="booking-time">{formatDate(period.startDate, true)} – {formatDate(period.endDate, true)}</p>
                  <p className={period.cancelledAt ? 'booking-time' : 'maintenance-warning'}>
                    {period.cancelledAt ? 'Đã hủy' : 'Chưa hủy'}
                  </p>
                </div>
                {period.cancelledAt ? null : confirmingId === period.id ? (
                  <div className="booking-actions">
                    <button type="button" className="btn-primary" disabled={busy} onClick={() => cancelPeriod(period.id)}>
                      Xác nhận hủy đợt
                    </button>
                    <button type="button" className="btn-secondary" disabled={busy} onClick={() => setConfirmingId(null)}>
                      Giữ đợt bảo trì
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-secondary" disabled={busy} onClick={() => setConfirmingId(period.id)}>
                    Hủy đợt bảo trì
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
