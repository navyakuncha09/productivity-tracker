const Modal = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6" onClick={onClose}>
      <div 
        className={`bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 w-full ${sizes[size]} max-h-[90vh] overflow-y-auto mx-4 animate-in fade-in zoom-in duration-200`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white/50 backdrop-blur-sm rounded-t-3xl border-b border-white/50 z-10 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-gray-900">{title}</h3>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-gray-200 rounded-xl transition-colors text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
        </div>
        <div className="p-8">
          {children}
        </div>
        <div className="sticky bottom-0 bg-white/50 backdrop-blur-sm rounded-b-3xl border-t border-white/50 p-6 mt-auto">
          <div className="flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-6 py-3 text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              Cancel
            </button>
            <button className="btn-primary px-8 py-3">
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Modal;

