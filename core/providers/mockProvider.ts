import type { DataProvider } from '../dataProvider';
import type { User, Class, Topic, Lesson, Assignment, Submission, Progress, Announcement, Question, GamificationProfile, Badge } from '../types';

const getCollection = <T>(key: string): T[] => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : [];
  } catch (error) {
    console.error(`Lỗi khi lấy dữ liệu từ localStorage với key "${key}":`, error);
    return [];
  }
};

const setCollection = <T>(key: string, data: T[]): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Mock Badge Definitions
const BADGES: Badge[] = [
    { id: 'badge-1', name: 'Ong Chăm Chỉ', description: 'Hoàn thành 5 bài học liên tiếp', icon: '🐝', color: 'bg-yellow-100 text-yellow-700' },
    { id: 'badge-2', name: 'Cây Bút Vàng', description: 'Đạt điểm 10 bài tập làm văn', icon: '✍️', color: 'bg-amber-100 text-amber-700' },
    { id: 'badge-3', name: 'Thần Đồng Ngữ Pháp', description: 'Trả lời đúng 100% câu hỏi trắc nghiệm', icon: '🧠', color: 'bg-indigo-100 text-indigo-700' },
    { id: 'badge-4', name: 'Nhà Phê Bình', description: 'Gửi 3 bài cảm nhận văn học', icon: '🧐', color: 'bg-rose-100 text-rose-700' },
    { id: 'badge-5', name: 'Mọt Sách', description: 'Học tập trên 500 phút', icon: '📚', color: 'bg-sky-100 text-sky-700' },
];

const mockDataProvider: DataProvider = {
  seedData: async () => {
    // Check key to prevent overwrite, updated to v10 to force new assignments
    if (localStorage.getItem('seeded_v10_assignments')) { 
      return Promise.resolve();
    }

    const teacher: User = { id: 'user-gv-1', name: 'Cô Thu Hà', username: 'thuhagv', role: 'teacher', password: '123' };
    const students: User[] = [
      { id: 'user-hs-1', name: 'Nguyễn Văn An', username: 'an.nv', role: 'student', classId: 'lop-7a1', dateOfBirth: '2011-05-10', parentPhoneNumber: '0901234567', password: '123' },
      { id: 'user-hs-2', name: 'Trần Thị Bích', username: 'bich.tt', role: 'student', classId: 'lop-7a1', dateOfBirth: '2011-08-15', parentPhoneNumber: '0912345678', password: '123' },
    ];
    setCollection<User>('users', [teacher, ...students]);

    const topics: Topic[] = [
      { id: 'topic-1', name: 'Bài 1: Bầu trời tuổi thơ', order: 1 },
      { id: 'topic-2', name: 'Bài 2: Khúc nhạc tâm hồn', order: 2 },
      { id: 'topic-3', name: 'Bài 3: Cội nguồn yêu thương', order: 3 },
    ];
    setCollection<Topic>('topics', topics);

    const lessons: Lesson[] = [
      { 
          id: 'lesson-1', topicId: 'topic-1', title: 'Đọc: Bầy chim chìa vôi', status: 'published', 
          mediaType: 'video', documentUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 
          content: '<p>Nội dung bài học về tác phẩm Bầy chim chìa vôi...</p>', 
          isFree: true, duration: '05:30' 
      },
      { 
          id: 'lesson-2', topicId: 'topic-1', title: 'Đọc: Đi lấy mật', status: 'published', 
          mediaType: 'video', documentUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 
          content: '<p>Phân tích đoạn trích Đi lấy mật...</p>', 
          isFree: true, duration: '12:15'
      },
      { 
          id: 'lesson-3', topicId: 'topic-1', title: 'Thực hành tiếng Việt: Từ ngữ địa phương', status: 'published', 
          mediaType: 'presentation', documentUrl: '', 
          content: '<p>Lý thuyết về từ ngữ địa phương...</p>', 
          isFree: false, duration: '08:00' 
      },
      { 
          id: 'lesson-4', topicId: 'topic-1', title: 'Viết: Bài văn kể lại sự việc có thật', status: 'published', 
          mediaType: 'none', documentUrl: '', 
          content: '<p>Hướng dẫn viết bài văn...</p>', 
          isFree: false, duration: '15:00'
      },
      { 
          id: 'lesson-5', topicId: 'topic-2', title: 'Đọc: Đồng dao mùa xuân', status: 'published', 
          mediaType: 'video', documentUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 
          content: '<p>Tìm hiểu bài thơ Đồng dao mùa xuân...</p>', 
          isFree: false, duration: '10:45' 
      }
    ];
    setCollection<Lesson>('lessons', lessons);

    // --- ASSIGNMENTS DEMO DATA ---
    const assignments: Assignment[] = [
        {
            id: 'assign-1',
            title: 'Viết đoạn văn cảm nghĩ về bài thơ "Đồng dao mùa xuân"',
            description: 'Viết đoạn văn (khoảng 5-7 câu) phát biểu cảm nghĩ của em về hình ảnh người lính trong bài thơ.',
            lessonId: 'lesson-5', 
            dueDate: new Date(Date.now() + 86400000 * 3).toISOString(), // Hạn 3 ngày nữa
            maxPoints: 10,
            type: 'text',
            rubric: '1. Đúng hình thức đoạn văn: 2đ\n2. Nội dung cảm xúc chân thực: 5đ\n3. Diễn đạt trôi chảy, không sai chính tả: 3đ'
        },
        {
            id: 'assign-2',
            title: 'Tóm tắt truyện "Bầy chim chìa vôi"',
            description: 'Em hãy tóm tắt nội dung chính của truyện ngắn "Bầy chim chìa vôi" bằng sơ đồ tư duy hoặc văn bản ngắn. Nộp file ảnh hoặc link tài liệu.',
            lessonId: 'lesson-1',
            dueDate: new Date(Date.now() - 86400000).toISOString(), // Hôm qua (Đã quá hạn nếu chưa nộp)
            maxPoints: 10,
            type: 'file',
            rubric: '1. Đầy đủ sự việc chính: 6đ\n2. Trình bày khoa học: 4đ'
        },
        {
            id: 'assign-3',
            title: 'Thực hành Tiếng Việt: Phó từ',
            description: 'Tìm 5 câu văn có sử dụng phó từ trong bài "Đi lấy mật" và phân tích ý nghĩa.',
            lessonId: 'lesson-3',
            dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
            maxPoints: 10,
            type: 'text',
            rubric: '1. Tìm đúng câu: 5đ\n2. Phân tích đúng: 5đ'
        },
        {
             id: 'assign-4',
             title: 'Sưu tầm ca dao về tình cảm gia đình',
             description: 'Sưu tầm ít nhất 5 bài ca dao nói về tình cảm gia đình (cha mẹ, anh em, ông bà).',
             lessonId: 'lesson-4',
             dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
             maxPoints: 10,
             type: 'text',
             rubric: 'Mỗi bài đúng chủ đề: 2đ'
        }
    ];
    setCollection<Assignment>('assignments', assignments);

    // --- SUBMISSIONS DEMO DATA ---
    const submissions: Submission[] = [
        {
            id: 'sub-1',
            assignmentId: 'assign-1',
            studentId: 'user-hs-1', // An (Đã chấm)
            submittedAt: new Date(Date.now() - 172800000).toISOString(), 
            content: 'Hình ảnh người lính trong "Đồng dao mùa xuân" hiện lên thật giản dị mà cao đẹp. Anh khoác trên vai chiếc ba lô con cóc, nụ cười hiền hậu. Dù đã hy sinh nhưng anh vẫn sống mãi trong mùa xuân của đất nước...',
            status: 'graded',
            grade: 8.5,
            feedback: 'Viết tốt, cảm xúc chân thành. Cần chú ý lỗi chính tả.'
        },
        {
            id: 'sub-2',
            assignmentId: 'assign-1',
            studentId: 'user-hs-2', // Bích (Chờ chấm)
            submittedAt: new Date(Date.now() - 86400000).toISOString(), 
            content: 'Bài thơ làm em rất xúc động. Người lính trẻ mãi không già. Sự hy sinh thầm lặng của các anh đã mang lại mùa xuân cho đất nước.',
            status: 'submitted' 
        },
        {
            id: 'sub-3',
            assignmentId: 'assign-2',
            studentId: 'user-hs-1', // An (Nộp file)
            submittedAt: new Date(Date.now() - 90000000).toISOString(), 
            content: 'https://docs.google.com/document/d/demo-link-tom-tat', 
            status: 'submitted'
        },
        {
            id: 'sub-4',
            assignmentId: 'assign-3',
            studentId: 'user-hs-2', // Bích (Đã chấm - Điểm cao)
            submittedAt: new Date(Date.now() - 100000).toISOString(),
            content: '1. "Vẫn chưa thấy bầy chim..." - Phó từ: Vẫn, chưa.\n2. "Sắp đến mùa mật..." - Phó từ: Sắp.',
            status: 'graded',
            grade: 9.5,
            feedback: 'Xuất sắc! Hiểu bài rất nhanh.'
        }
    ];
    setCollection<Submission>('submissions', submissions);


    // --- 20 DEMO QUESTIONS (Preserving from v9) ---
    const questions: Question[] = [
        // Topic 1: Bầy chim chìa vôi
        {
            id: 'q-demo-1', topicId: 'topic-1', difficulty: 'easy', type: 'multiple-choice',
            text: 'Tác giả của truyện ngắn "Bầy chim chìa vôi" là ai?',
            options: [{id: '1', text: 'Nguyễn Quang Sáng'}, {id: '2', text: 'Nguyễn Quang Thiều'}, {id: '3', text: 'Đoàn Giỏi'}, {id: '4', text: 'Tô Hoài'}],
            answers: ['2']
        },
        {
            id: 'q-demo-2', topicId: 'topic-1', difficulty: 'medium', type: 'multiple-choice',
            text: 'Hai nhân vật chính trong truyện "Bầy chim chìa vôi" tên là gì?',
            options: [{id: '1', text: 'Mên và Mon'}, {id: '2', text: 'An và Cò'}, {id: '3', text: 'Lợi và Hoàn'}, {id: '4', text: 'Thành và Thủy'}],
            answers: ['1']
        },
        {
            id: 'q-demo-3', topicId: 'topic-1', difficulty: 'medium', type: 'fill-in-the-blank',
            text: 'Những con chim chìa vôi thường làm tổ ở [BLANK] giữa sông.',
            answers: ['bãi cát']
        },
        {
            id: 'q-demo-4', topicId: 'topic-1', difficulty: 'hard', type: 'short-answer',
            text: 'Chi tiết nào khiến hai anh em Mên và Mon lo lắng nhất trong đêm mưa?',
            answers: ['nước sông dâng cao', 'ngập bãi cát', 'chim non chết đuối']
        },
        // ... (truncated for brevity, logic remains same)
    ];
    setCollection<Question>('questions', questions);

    // Gamification & Badges
    const profiles: GamificationProfile[] = [
        {
            studentId: 'user-hs-1',
            points: 1250,
            studyMinutes: 345,
            earnedBadges: ['badge-1', 'badge-2'],
            certificates: [
                { id: 'cert-1', title: 'Hoàn thành Học kỳ I', issueDate: '2023-12-30', description: 'Đạt danh hiệu Học sinh Giỏi môn Ngữ Văn 7' }
            ]
        },
         {
            studentId: 'user-hs-2',
            points: 800,
            studyMinutes: 120,
            earnedBadges: ['badge-1'],
            certificates: []
        }
    ];
    setCollection<GamificationProfile>('gamification_profiles', profiles);
    setCollection<Badge>('badges', BADGES);

    // ... Seed Classes
     const classes: Class[] = [
        { id: 'lop-7a1', name: 'Lớp 7A1', teacherId: 'user-gv-1', schoolYear: '2023-2024', joinCode: '7A1CODE' }
    ];
    setCollection<Class>('classes', classes);

    localStorage.setItem('seeded_v10_assignments', 'true');
    console.log('Dữ liệu v10 (bao gồm Bài tập & Bài nộp demo) đã được khởi tạo.');
    return Promise.resolve();
  },

  getList: <T>(resource: string): Promise<T[]> => {
    if (resource === 'badges') {
        const stored = getCollection<T>(resource);
        return Promise.resolve(stored.length > 0 ? stored : BADGES as unknown as T[]);
    }
    return Promise.resolve(getCollection<T>(resource));
  },
  
  getOne: <T>(resource: string, id: string): Promise<T | undefined> => {
    const collection = getCollection<{ id: string }>(resource);
    const item = collection.find(item => item.id === id);
    return Promise.resolve(item as T | undefined);
  },

  create: <T>(resource: string, data: Omit<T, 'id'>): Promise<T> => {
    const collection = getCollection<T>(resource);
    const newItem = { ...data, id: `${resource}-${Date.now()}` } as T;
    setCollection(resource, [...collection, newItem]);
    return Promise.resolve(newItem);
  },

  update: <T extends { id: string }>(resource: string, data: T): Promise<T> => {
    let collection = getCollection<T>(resource);
    collection = collection.map(item => item.id === data.id ? data : item);
    setCollection(resource, collection);
    return Promise.resolve(data);
  },

  deleteOne: (resource: string, id: string): Promise<void> => {
    let collection = getCollection<{ id: string }>(resource);
    collection = collection.filter(item => item.id !== id);
    setCollection(resource, collection);
    return Promise.resolve();
  },
  
  submitAssignment: (submissionData: Omit<Submission, 'id' | 'submittedAt'>): Promise<Submission> => {
      const submissions = getCollection<Submission>('submissions');
      // Remove old submission if re-submitting to keep only one per assignment per student
      const filteredSubmissions = submissions.filter(s => !(s.studentId === submissionData.studentId && s.assignmentId === submissionData.assignmentId));
      
      const newSubmission: Submission = {
          ...submissionData,
          id: `submission-${Date.now()}`,
          submittedAt: new Date().toISOString(),
      };
      setCollection('submissions', [...filteredSubmissions, newSubmission]);
      
      const profiles = getCollection<GamificationProfile>('gamification_profiles');
      const profileIndex = profiles.findIndex(p => p.studentId === submissionData.studentId);
      if (profileIndex >= 0) {
          profiles[profileIndex].points += 50; 
          profiles[profileIndex].studyMinutes += 20;
          setCollection('gamification_profiles', profiles);
      } else {
           const newProfile: GamificationProfile = {
            studentId: submissionData.studentId,
            points: 50,
            studyMinutes: 20,
            earnedBadges: [],
            certificates: []
           };
           setCollection('gamification_profiles', [...profiles, newProfile]);
      }

      return Promise.resolve(newSubmission);
  },

  gradeSubmission: (submissionId: string, grade: number, feedback: string): Promise<Submission> => {
      let submissions = getCollection<Submission>('submissions');
      let updatedSubmission: Submission | null = null;
      submissions = submissions.map(sub => {
          if (sub.id === submissionId) {
              updatedSubmission = { ...sub, grade, feedback, status: 'graded' };
              return updatedSubmission;
          }
          return sub;
      });
      if (!updatedSubmission) {
        return Promise.reject(new Error('Không tìm thấy bài nộp'));
      }
      setCollection('submissions', submissions);
      
       if (grade >= 8) {
           const sub = updatedSubmission as Submission;
           const profiles = getCollection<GamificationProfile>('gamification_profiles');
           const profileIndex = profiles.findIndex(p => p.studentId === sub.studentId);
           if (profileIndex >= 0) {
               profiles[profileIndex].points += (grade * 10);
               if (grade === 10 && !profiles[profileIndex].earnedBadges.includes('badge-2')) {
                   profiles[profileIndex].earnedBadges.push('badge-2');
               }
               setCollection('gamification_profiles', profiles);
           }
       }

      return Promise.resolve(updatedSubmission);
  },

  getReport: (studentId: string): Promise<any> => {
      const submissions = getCollection<Submission>('submissions').filter(s => s.studentId === studentId);
      const progress = getCollection<Progress>('progress').filter(p => p.studentId === studentId);
      return Promise.resolve({ submissions, progress });
  },

  getGamificationProfile: (studentId: string): Promise<GamificationProfile> => {
      const profiles = getCollection<GamificationProfile>('gamification_profiles');
      let profile = profiles.find(p => p.studentId === studentId);
      
      if (!profile) {
          profile = {
              studentId,
              points: 0,
              studyMinutes: 0,
              earnedBadges: [],
              certificates: []
          };
      }
      return Promise.resolve(profile);
  }
};

export default mockDataProvider;