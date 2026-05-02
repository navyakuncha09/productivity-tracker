const TaskManager = ({ tasks, onAddTask, onToggleTask }) => {
  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;

  return (
    <div className="bg-white/60 backdrop-blur-xl rounded-3xl p-10 border border-white/50">
      <h3 className="text-2xl font-bold text-gray-900 mb-8">Quick Tasks</h3>
      <form onSubmit={onAddTask} className="mb-8">
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Add quick task..."
            className="flex-1 px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <button 
            type="submit" 
            className="px-8 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all whitespace-nowrap"
          >
            Add Task
          </button>
        </div>
      </form>
      <div className="space-y-3 max-h-60 overflow-y-auto">
        {tasks.map(task => (
          <div key={task.id} className="flex items-center p-4 hover:bg-gray-50 rounded-2xl transition-colors">
            <button
              onClick={() => onToggleTask(task.id)}
              className={`w-6 h-6 mr-4 rounded-lg flex items-center justify-center border-2 transition-all ${
                task.completed 
                  ? 'bg-emerald-500 border-emerald-500 text-white' 
                  : 'border-gray-300 hover:border-emerald-400'
              }`}
            >
              {task.completed && '✅'}
            </button>
            <span className={`${task.completed ? 'line-through text-gray-500' : 'font-medium text-gray-900'}`}>
              {task.title}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-6 pt-6 border-t border-gray-200 text-sm text-gray-500">
        {completedTasks} of {totalTasks} tasks completed
      </div>
    </div>
  );
};

export default TaskManager;

