import type { DataProvider } from '../dataProvider';
import type { User, Submission, GamificationProfile, Badge } from '../types';

// --- CẤU HÌNH LIÊN KẾT ---

// 1. Link API Apps Script (Dùng để GHI dữ liệu: Đăng ký, Nộp bài...)
const API_URL = 'https://script.google.com/macros/s/AKfycby04glF01lauHAiUwaE18MqBB2o7jYuHKJNybnRws5DUVpI2JsxSdxlLLNoShjF_cYK6g/exec';

// 2. Link CSV Public (Dùng để ĐỌC dữ liệu: Đăng nhập). 
// BẠN HÃY THAY LINK DƯỚI ĐÂY BẰNG LINK TỪ BƯỚC "PUBLISH TO WEB" -> CSV CỦA BẠN
const USERS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ.../pub?gid=0&single=true&output=csv'; 

// --- END CẤU HÌNH ---

const RESOURCE_MAP: Record<string, string> = {
  users: 'Users',
  classes: 'Classes',
  subjects: 'Subjects',
  topics: 'Topics',
  lessons: 'Lessons',
  assignments: 'Assignments',
  questions: 'Questions',
  submissions: 'Submissions',
  progress: 'Progress',
  announcements: 'Announcements',
  gamification_profiles: 'GamificationProfiles'
};

// Hàm hỗ trợ chuyển đổi CSV text sang JSON Object
const csvToJson = (csvText: string) => {
    const lines = csvText.split(/\r\n|\n/);
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    
    const result = [];
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const currentline = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
        
        const obj: any = {};
        let hasData = false;
        
        headers.forEach((header, index) => {
            let val = currentline[index] ? currentline[index].replace(/^"|"$/g, '') : '';
            // Clean value
            if (val && val.startsWith(',')) val = val.substring(1);
            obj[header] = val.trim();
            if(obj[header]) hasData = true;
        });

        if (hasData) result.push(obj);
    }
    return result;
};

const BADGES: Badge[] = [
    { id: 'badge-1', name: 'Ong Chăm Chỉ', description: 'Hoàn thành 5 bài học liên tiếp', icon: '🐝', color: 'bg-yellow-100 text-yellow-700' },
    { id: 'badge-2', name: 'Cây Bút Vàng', description: 'Đạt điểm 10 bài tập làm văn', icon: '✍️', color: 'bg-amber-100 text-amber-700' },
    { id: 'badge-3', name: 'Thần Đồng Ngữ Pháp', description: 'Trả lời đúng 100% câu hỏi trắc nghiệm', icon: '🧠', color: 'bg-indigo-100 text-indigo-700' },
    { id: 'badge-4', name: 'Nhà Phê Bình', description: 'Gửi 3 bài cảm nhận văn học', icon: '🧐', color: 'bg-rose-100 text-rose-700' },
    { id: 'badge-5', name: 'Mọt Sách', description: 'Học tập trên 500 phút', icon: '📚', color: 'bg-sky-100 text-sky-700' },
];

const fetchAPI = async (action: string, resource: string, payload: any = {}) => {
    const mappedResource = RESOURCE_MAP[resource] || resource;
    
    const response = await fetch(API_URL, {
        method: 'POST',
        mode: 'cors', 
        headers: {
            'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({ 
            action, 
            resource: mappedResource, 
            payload 
        })
    });

    const text = await response.text();
    let json;
    try {
        json = JSON.parse(text);
    } catch (e) {
        console.error("Lỗi parse JSON từ Google Sheet:", text);
        throw new Error(`Lỗi kết nối Server Apps Script.`);
    }

    if (!json.ok) {
        throw new Error(json.error || 'Lỗi xử lý từ Google Sheet Backend');
    }
    return json.data;
};

const googleDataProvider: DataProvider = {
    seedData: async () => {
        try {
            await fetchAPI('seed', 'Users');
        } catch (e) { console.error(e); }
    },

    getList: async <T>(resource: string): Promise<T[]> => {
        if (resource === 'badges') return BADGES as unknown as T[];
        
        // --- CƠ CHẾ FAST LOGIN: Đọc từ CSV Public ---
        if (resource === 'users' && USERS_CSV_URL && !USERS_CSV_URL.includes('YOUR_NEW_LINK_HERE')) {
            try {
                console.log("🚀 Đang tải Users từ CSV Public...");
                const response = await fetch(USERS_CSV_URL);
                if (response.ok) {
                    const csvText = await response.text();
                    const users = csvToJson(csvText);
                    console.log(`✅ Đã tải ${users.length} user từ CSV.`);
                    if (users.length > 0) return users as unknown as T[];
                }
            } catch (e) {
                console.warn("⚠️ Lỗi tải CSV, chuyển sang dùng API chậm hơn...", e);
            }
        }
        
        // Fallback: Nếu CSV lỗi hoặc không phải resource users, dùng API cũ
        let data: T[] = [];
        try {
            data = await fetchAPI('getList', resource);
        } catch (e) {
            console.error(`Error fetching ${resource}:`, e);
            data = [] as unknown as T[];
        }

        // Inject Demo Admin (Fallback an toàn)
        if (resource === 'users') {
             const demoAdmin = {
                id: 'demo-admin',
                name: 'Quản trị viên (Demo)',
                username: 'admin',
                password: '123',
                role: 'teacher'
            };
            const users = data as unknown as any[];
            if (!users.find(u => u.username === 'admin')) {
                return [...users, demoAdmin] as unknown as T[];
            }
        }

        return data;
    },

    getOne: async <T>(resource: string, id: string): Promise<T | undefined> => {
        if (resource === 'badges') return BADGES.find(b => b.id === id) as unknown as T;
        return await fetchAPI('getOne', resource, { id });
    },

    create: async <T>(resource: string, data: Omit<T, 'id'>): Promise<T> => {
        return await fetchAPI('create', resource, data);
    },

    update: async <T extends { id: string }>(resource: string, data: T): Promise<T> => {
        return await fetchAPI('update', resource, data);
    },

    deleteOne: async (resource: string, id: string): Promise<void> => {
        await fetchAPI('delete', resource, { id });
    },

    submitAssignment: async (submissionData) => {
        const newSubmission = await fetchAPI('create', 'submissions', {
            ...submissionData,
            submittedAt: new Date().toISOString()
        });
        return newSubmission;
    },

    gradeSubmission: async (submissionId, grade, feedback) => {
        const updatedSubmission = await fetchAPI('update', 'submissions', {
            id: submissionId,
            grade,
            feedback,
            status: 'graded'
        });
        return updatedSubmission;
    },

    getReport: async (studentId) => {
        const submissions = await googleDataProvider.getList<Submission>('submissions');
        const progress = await googleDataProvider.getList<any>('progress');
        return {
            submissions: submissions.filter(s => s.studentId === studentId),
            progress: progress.filter(p => p.studentId === studentId)
        };
    },

    getGamificationProfile: async (studentId) => {
        try {
            const profile = await fetchAPI('getOne', 'gamification_profiles', { id: studentId });
            if (profile) return profile;
        } catch(e) {}

        return {
            studentId,
            points: 0,
            studyMinutes: 0,
            earnedBadges: [],
            certificates: []
        };
    }
};

export default googleDataProvider;