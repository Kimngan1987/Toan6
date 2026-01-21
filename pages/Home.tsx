import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { BookOpenIcon, KeyIcon, UsersIcon, PlusIcon } from '../components/icons';

const Home: React.FC = () => {
  const { user, login, register, isLoading, isSyncing, error: authError } = useAuth();
  const navigate = useNavigate();
  
  // State chung
  const [isRegistering, setIsRegistering] = useState(false); // Toggle Login/Register mode
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Register State
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (!isLoading && user) {
      navigate(user.role === 'teacher' ? '/admin' : '/app');
    }
  }, [user, isLoading, navigate]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    if (!username || !password) {
        setError('Vui lòng nhập đầy đủ thông tin.');
        setIsSubmitting(false);
        return;
    }

    const success = await login(username, password);
    
    if (!success) {
      setError('Tên đăng nhập hoặc mật khẩu không đúng.');
    }
    setIsSubmitting(false);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setSuccessMessage('');
      setIsSubmitting(true);

      // Validation
      if (!newName || !newUsername || !newPassword || !confirmPassword) {
          setError('Vui lòng điền đầy đủ tất cả các trường.');
          setIsSubmitting(false);
          return;
      }

      if (newPassword !== confirmPassword) {
          setError('Mật khẩu xác nhận không khớp.');
          setIsSubmitting(false);
          return;
      }

      if (newPassword.length < 3) {
          setError('Mật khẩu phải có ít nhất 3 ký tự.');
          setIsSubmitting(false);
          return;
      }

      // Call Register
      const result = await register(newName, newUsername, newPassword);

      if (result.success) {
          setSuccessMessage('Đăng ký thành công! Đang tự động đăng nhập...');
          // Tự động đăng nhập sau khi đăng ký thành công
          setTimeout(async () => {
              await login(newUsername, newPassword);
          }, 1500);
      } else {
          setError(result.message || 'Đăng ký thất bại.');
          setIsSubmitting(false);
      }
  };

  const fillCredentials = (u: string, p: string) => {
      setUsername(u);
      setPassword(p);
      setError('');
      if (isRegistering) setIsRegistering(false);
  };

  // Màn hình Loading khi chưa có dữ liệu Cache
  if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
            <div className="relative">
                <div className="w-16 h-16 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin"></div>
                <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center">
                    <BookOpenIcon className="w-6 h-6 text-sky-600" />
                </div>
            </div>
            <p className="mt-4 text-slate-600 font-medium animate-pulse">Đang tải dữ liệu lần đầu...</p>
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-slate-100 min-h-[550px]">
        
        {/* Left Side: Branding & Info */}
        <div className="w-full md:w-1/2 bg-sky-600 p-8 md:p-12 flex flex-col justify-between text-white relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                 <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
                 </svg>
            </div>
            
            <div className="relative z-10">
                <div className="flex items-center space-x-3 mb-6">
                    <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                        <BookOpenIcon className="w-8 h-8 text-white" />
                    </div>
                    <span className="text-xl font-bold tracking-wide">LMS EDU</span>
                </div>
                <h1 className="text-4xl font-bold mb-4 leading-tight">Hệ thống quản lý<br/>Học tập Ngữ Văn 7</h1>
                <p className="text-sky-100 text-lg">Kết nối tri thức với cuộc sống. Nền tảng học tập trực tuyến dành cho giáo viên và học sinh.</p>
            </div>

            <div className="relative z-10 mt-8 md:mt-0">
                <div className="bg-sky-700/50 rounded-xl p-4 backdrop-blur-sm border border-sky-500/30">
                    <p className="text-sm font-medium mb-2 text-sky-200 uppercase tracking-wider">Trạng thái kết nối</p>
                    {authError ? (
                        <div className="flex items-center text-red-200 text-sm">
                             <span className="w-2 h-2 bg-red-400 rounded-full mr-2"></span>
                             Mất kết nối server (Dùng cache cũ)
                        </div>
                    ) : isSyncing ? (
                        <div className="flex items-center text-yellow-200 text-sm">
                             <span className="w-2 h-2 bg-yellow-400 rounded-full mr-2 animate-pulse"></span>
                             Đang cập nhật dữ liệu mới...
                        </div>
                    ) : (
                        <div className="flex items-center text-green-200 text-sm">
                             <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                             Đã đồng bộ dữ liệu
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Right Side: Login/Register Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 bg-white flex flex-col justify-center">
            
            {/* Header Switcher */}
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">
                    {isRegistering ? 'Tạo tài khoản mới' : 'Đăng nhập'}
                </h2>
                <p className="text-slate-500 mt-2 text-sm">
                    {isRegistering 
                        ? 'Nhập thông tin để đăng ký tài khoản học sinh' 
                        : 'Nhập thông tin tài khoản của bạn để truy cập'}
                </p>
            </div>

            {/* Error / Success Messages */}
            {(error || successMessage) && (
                <div className={`mb-4 p-4 rounded-md flex ${successMessage ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <div className="flex-shrink-0">
                        {successMessage ? (
                             <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                        ) : (
                             <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                        )}
                    </div>
                    <div className="ml-3">
                        <p className={`text-sm ${successMessage ? 'text-green-700' : 'text-red-700'}`}>{successMessage || error}</p>
                    </div>
                </div>
            )}

            {isRegistering ? (
                /* --- REGISTER FORM --- */
                <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-fade-in">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Họ và tên</label>
                        <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            className="block w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all sm:text-sm"
                            placeholder="VD: Nguyễn Văn A"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Tên đăng nhập</label>
                        <input
                            type="text"
                            value={newUsername}
                            onChange={(e) => setNewUsername(e.target.value)}
                            className="block w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all sm:text-sm"
                            placeholder="VD: nam.nv"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Mật khẩu</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="block w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all sm:text-sm"
                                placeholder="••••••"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Nhập lại MK</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="block w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all sm:text-sm"
                                placeholder="••••••"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-bold text-white transition-all 
                            ${isSubmitting ? 'bg-sky-400 cursor-wait' : 'bg-green-600 hover:bg-green-700 hover:shadow-lg active:scale-95'} 
                            focus:outline-none`}
                    >
                        {isSubmitting ? 'Đang xử lý...' : 'Đăng ký'}
                    </button>

                    <div className="text-center mt-4">
                        <span className="text-sm text-slate-500">Đã có tài khoản? </span>
                        <button 
                            type="button" 
                            onClick={() => { setIsRegistering(false); setError(''); setSuccessMessage(''); }}
                            className="text-sm font-bold text-sky-600 hover:text-sky-800 hover:underline"
                        >
                            Quay lại đăng nhập
                        </button>
                    </div>
                </form>
            ) : (
                /* --- LOGIN FORM --- */
                <form onSubmit={handleLoginSubmit} className="space-y-5 animate-fade-in">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Tên đăng nhập (Username)</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <UsersIcon className="h-5 w-5 text-slate-400 group-focus-within:text-sky-500 transition-colors" />
                            </div>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="block w-full pl-10 pr-3 py-3 border border-slate-300 rounded-lg leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all sm:text-sm"
                                placeholder="VD: an.nv"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1 ml-1">Mật khẩu (Password)</label>
                        <div className="relative group">
                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <KeyIcon className="h-5 w-5 text-slate-400 group-focus-within:text-sky-500 transition-colors" />
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="block w-full pl-10 pr-3 py-3 border border-slate-300 rounded-lg leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all sm:text-sm"
                                placeholder="••••••••"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-bold text-white transition-all transform 
                            ${isSubmitting 
                                ? 'bg-sky-400 cursor-wait' 
                                : 'bg-sky-600 hover:bg-sky-700 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
                            } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500`}
                    >
                        {isSubmitting ? (
                            <span className="flex items-center">
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                {isSyncing ? 'Đang kiểm tra server...' : 'Đang xác thực...'}
                            </span>
                        ) : 'Đăng nhập'}
                    </button>

                    <div className="flex items-center justify-between mt-4">
                        <span className="text-sm text-slate-500">Chưa có tài khoản?</span>
                        <button 
                            type="button" 
                            onClick={() => { setIsRegistering(true); setError(''); setSuccessMessage(''); }}
                            className="text-sm font-bold text-sky-600 hover:text-sky-800 hover:underline flex items-center"
                        >
                            <PlusIcon className="w-4 h-4 mr-1"/>
                            Đăng ký ngay
                        </button>
                    </div>

                    {/* Quick Login Section based on Excel Data */}
                    <div className="mt-6 pt-6 border-t border-slate-100">
                        <div className="text-xs text-center text-slate-400 mb-3 uppercase font-semibold">Tài khoản mẫu (Demo)</div>
                        <div className="grid grid-cols-3 gap-3">
                            <button 
                                type="button"
                                onClick={() => fillCredentials('thuhagv', '123')}
                                className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-lg hover:bg-sky-50 hover:border-sky-200 transition-colors group"
                            >
                                <span className="font-bold text-slate-700 group-hover:text-sky-700 text-sm">Cô Thu Hà</span>
                                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 rounded mt-1">Giáo viên</span>
                            </button>
                            <button 
                                type="button"
                                onClick={() => fillCredentials('an.nv', '123')}
                                className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-lg hover:bg-sky-50 hover:border-sky-200 transition-colors group"
                            >
                                <span className="font-bold text-slate-700 group-hover:text-sky-700 text-sm">Bạn An</span>
                                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 rounded mt-1">Học sinh</span>
                            </button>
                            <button 
                                 type="button"
                                 onClick={() => fillCredentials('bich.tt', '123')}
                                 className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-lg hover:bg-sky-50 hover:border-sky-200 transition-colors group"
                            >
                                <span className="font-bold text-slate-700 group-hover:text-sky-700 text-sm">Bạn Bích</span>
                                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 rounded mt-1">Học sinh</span>
                            </button>
                        </div>
                    </div>
                </form>
            )}

        </div>
      </div>
    </div>
  );
};

export default Home;