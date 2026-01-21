import React, { createContext, useState, useEffect, ReactNode } from 'react';
import type { User } from '../core/types';
import { mockProvider } from '../core/provider';

interface AuthContextType {
  user: User | null;
  users: User[];
  login: (username: string, password: string) => Promise<boolean>;
  register: (name: string, username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isLoading: boolean;
  isSyncing: boolean;
  error?: string;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_CACHE_KEY = 'cached_users_list_v3'; // Version mới để clear cache cũ

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string>('');

  const loadUsers = async () => {
      try {
          setIsSyncing(true);
          // mockProvider.getList bây giờ sẽ ưu tiên CSV (rất nhanh)
          const fetchedUsers = await mockProvider.getList<User>('users');
          
          if (fetchedUsers && fetchedUsers.length > 0) {
              setUsers(fetchedUsers);
              localStorage.setItem(USER_CACHE_KEY, JSON.stringify(fetchedUsers));
          } else {
              // Fallback nếu không tải được gì: Thử lấy từ cache cũ
              const cached = localStorage.getItem(USER_CACHE_KEY);
              if (cached) setUsers(JSON.parse(cached));
          }
      } catch (err) {
          console.error("Failed to load users", err);
          setError("Không thể tải danh sách tài khoản.");
          const cached = localStorage.getItem(USER_CACHE_KEY);
          if (cached) setUsers(JSON.parse(cached));
      } finally {
          setIsSyncing(false);
          setIsLoading(false);
      }
  };

  useEffect(() => {
    // Load users immediately on mount
    loadUsers();

    // Check logged in user
    const storedUserId = localStorage.getItem('currentUserId');
    const cachedUsers = localStorage.getItem(USER_CACHE_KEY);
    
    if (storedUserId && cachedUsers) {
        const parsedUsers = JSON.parse(cachedUsers);
        const found = parsedUsers.find((u: User) => u.id === storedUserId);
        if (found) setUser(found);
    }
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    const normalize = (str: string) => str ? str.trim().toLowerCase() : '';
    
    // 1. Check current state
    let foundUser = users.find(u => normalize(u.username) === normalize(username));

    // 2. Nếu không tìm thấy, thử reload lại 1 lần từ CSV (Force Refresh)
    if (!foundUser) {
        await loadUsers();
        // Lấy lại từ state mới (Lưu ý: do closure, state 'users' ở đây có thể cũ, nên lấy từ localStorage)
        const freshCache = localStorage.getItem(USER_CACHE_KEY);
        if (freshCache) {
            const freshUsers = JSON.parse(freshCache);
            foundUser = freshUsers.find((u: User) => normalize(u.username) === normalize(username));
        }
    }

    // Logic so sánh password (chấp nhận cả string và number từ excel)
    if (foundUser && String(foundUser.password) === String(password)) {
        setUser(foundUser);
        localStorage.setItem('currentUserId', foundUser.id);
        return true;
    }
    
    return false;
  };

  const register = async (name: string, username: string, password: string): Promise<{ success: boolean; message?: string }> => {
      try {
          // Tạo user mới qua API (Vẫn phải dùng Script API để ghi)
          const newUser: Omit<User, 'id'> = {
              name,
              username,
              password,
              role: 'student',
              classId: '',
              dateOfBirth: '',
              parentPhoneNumber: ''
          };

          const createdUser = await mockProvider.create<User>('users', newUser);
          
          // Cập nhật local state ngay lập tức để user vào được luôn
          const updatedUsers = [...users, createdUser];
          setUsers(updatedUsers);
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(updatedUsers));

          return { success: true };
      } catch (e) {
          return { success: false, message: 'Lỗi server khi tạo tài khoản.' };
      }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUserId');
  };

  return (
    <AuthContext.Provider value={{ user, users, login, register, logout, isLoading, isSyncing, error }}>
      {children}
    </AuthContext.Provider>
  );
};