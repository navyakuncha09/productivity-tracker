const Card = ({ title, value, icon, color = 'indigo', trend = null }) => {
  const colors = {
    indigo: 'from-indigo-500 to-indigo-600',
    purple: 'from-purple-500 to-purple-600', 
    emerald: 'from-emerald-500 to-emerald-600',
    blue: 'from-blue-500 to-blue-600'
    ,
    yellow: 'from-yellow-400 to-yellow-500',
    orange: 'from-orange-400 to-orange-500',
    gray: 'from-gray-300 to-gray-400'
  };

  return (
    <div className="group bg-white/70 backdrop-blur-xl rounded-3xl p-8 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border border-white/50 hover:border-indigo-200">
      <div className="flex items-center justify-between mb-6">
        <div className={`p-4 rounded-2xl bg-gradient-to-br ${colors[color]} text-white shadow-lg`}>
          <div className="text-2xl">{icon}</div>
        </div>
        {trend && (
          <span className={`text-sm font-semibold px-3 py-1 rounded-full ${trend > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
            {trend > 0 ? `+${trend}%` : `${trend}%`}
          </span>
        )}
      </div>
      <div>
        <h3 className="text-3xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{value}</h3>
        <p className="text-gray-500 font-medium">{title}</p>
      </div>
    </div>
  );
};

export default Card;

