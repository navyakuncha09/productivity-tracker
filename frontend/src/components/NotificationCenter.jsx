import { useNotifications } from '../contexts/NotificationContext.jsx';

const NotificationCenter = () => {
  const { openCenter, setOpenCenter, notifications, deleteNotification, markRead, markAllRead } = useNotifications();

  if (!openCenter) return null;

  return (
    <div className="fixed inset-0 z-70 bg-black/40 flex items-start justify-center p-6">
      <div className="max-w-3xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-lg">Notifications</h3>
          <div className="flex items-center space-x-2">
            <button onClick={markAllRead} className="text-sm text-blue-600">Mark all read</button>
            <button onClick={() => setOpenCenter(false)} className="px-3 py-1 rounded-lg bg-gray-100">Close</button>
          </div>
        </div>
        <div className="max-h-[70vh] overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="p-6 text-center text-gray-500">No notifications</p>
          ) : (
            notifications.map(n => (
              <div key={n.id} className={`p-4 border-b flex items-start justify-between ${n.read ? 'bg-white' : 'bg-blue-50'}`}>
                <div>
                  <div className="font-semibold">{n.message}</div>
                  <div className="text-xs text-gray-500 mt-1">{new Date(n.timestamp).toLocaleString()}</div>
                </div>
                <div className="flex items-center space-x-2">
                  {!n.read && (
                    <button onClick={() => markRead(n.id)} className="text-sm text-green-600">Mark read</button>
                  )}
                  <button onClick={() => deleteNotification(n.id)} className="text-sm text-red-600">Delete</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationCenter;
