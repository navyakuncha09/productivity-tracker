const Button = ({ children, variant = 'primary', size = 'md', className = '', onClick, disabled, type = 'button' }) => {
  const baseClasses = 'inline-flex items-center justify-center font-semibold rounded-2xl shadow-lg focus:outline-none focus:ring-4 focus:ring-offset-2 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:scale-100 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-gradient-to-r from-primary-500 to-primary-600 text-white hover:from-primary-600 hover:to-primary-700 focus:ring-primary-500 shadow-primary-500/25 border-transparent',
    secondary: 'bg-gradient-to-r from-secondary-500 to-secondary-600 text-white hover:from-secondary-600 hover:to-secondary-700 focus:ring-secondary-500 shadow-secondary-500/25 border-transparent',
    outline: 'bg-white/80 hover:bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-800 backdrop-blur-xl focus:ring-primary-500 shadow-lg hover:shadow-xl',
    danger: 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 focus:ring-red-500 shadow-red-500/25 border-transparent'
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg'
  };

  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed shadow-none transform-none hover:scale-100' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className} ${disabledClasses}`}
    >
      {children}
    </button>
  );
};

export default Button;

