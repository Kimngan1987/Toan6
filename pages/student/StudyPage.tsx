
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { mockProvider } from '../../core/provider';
import type { Lesson, Topic, Progress } from '../../core/types';
import { useAuth } from '../../hooks/useAuth';
import { BookOpenIcon, KeyIcon, ClockIcon, AwardIcon } from '../../components/icons';

// Khai báo kiểu cho YouTube API
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

const StudyPage: React.FC = () => {
    const { lessonId } = useParams<{ lessonId: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    
    // Data State
    const [topics, setTopics] = useState<Topic[]>([]);
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [progress, setProgress] = useState<Progress[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

    // Tracking State
    const [isCompleted, setIsCompleted] = useState(false);
    const [completionPercentage, setCompletionPercentage] = useState(0); // 0-100
    const [canComplete, setCanComplete] = useState(false); // Cho bài text/slide
    const [timeSpent, setTimeSpent] = useState(0); // Giây
    const [hasScrolledBottom, setHasScrolledBottom] = useState(false);
    
    // Refs
    const playerRef = useRef<any>(null);
    const playerContainerRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    // Current lesson derived from URL
    const currentLesson = useMemo(() => lessons.find(l => l.id === lessonId), [lessons, lessonId]);

    // --- 1. Fetch Data ---
    useEffect(() => {
        if (!user) return;
        const fetchData = async () => {
            setLoading(true);
            const [allTopics, allLessons, myProgress] = await Promise.all([
                mockProvider.getList<Topic>('topics'),
                mockProvider.getList<Lesson>('lessons'),
                mockProvider.getList<Progress>('progress')
            ]);
            
            const publishedLessons = allLessons.filter(l => l.status === 'published');
            setTopics(allTopics.sort((a,b) => a.order - b.order));
            setLessons(publishedLessons);
            
            // Set Progress
            const userProgress = myProgress.filter(p => p.studentId === user.id && p.completed);
            setProgress(userProgress);

            if (lessonId) {
                const activeLesson = publishedLessons.find(l => l.id === lessonId);
                if (activeLesson) {
                    setExpandedTopics(prev => new Set(prev).add(activeLesson.topicId));
                    // Check if already completed
                    const isDone = userProgress.some(p => p.lessonId === lessonId);
                    setIsCompleted(isDone);
                    setCompletionPercentage(isDone ? 100 : 0);
                    setCanComplete(isDone);
                }
            } else if (publishedLessons.length > 0) {
                 navigate(`/app/lessons/${publishedLessons[0].id}`, { replace: true });
            }
            setLoading(false);
        };
        fetchData();
    }, [user, lessonId, navigate]);

    // --- 2. Reset State when Lesson Changes ---
    useEffect(() => {
        // Reset tracking variables
        setCompletionPercentage(isCompleted ? 100 : 0);
        setTimeSpent(0);
        setHasScrolledBottom(false);
        setCanComplete(isCompleted);

        // Clear Timer
        if (timerRef.current) clearInterval(timerRef.current);

        // Start Timer for Text/Document lessons
        if (currentLesson && currentLesson.mediaType !== 'video' && !isCompleted) {
            timerRef.current = setInterval(() => {
                setTimeSpent(prev => prev + 1);
            }, 1000);
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [lessonId, isCompleted, currentLesson]);

    // --- 3. Check Text/Document Completion Logic ---
    useEffect(() => {
        if (currentLesson?.mediaType !== 'video' && !isCompleted) {
            // Logic: Phải ở lại trang ít nhất 15 giây VÀ cuộn xuống cuối (hoặc nội dung ngắn)
            const MIN_TIME_SECONDS = 15; 
            const timeProgress = Math.min((timeSpent / MIN_TIME_SECONDS) * 100, 100);
            
            // Nếu là bài Text/Presentation/Document
            // Tính % dựa trên thời gian đọc + trạng thái scroll
            let totalPercent = 0;
            if (hasScrolledBottom) {
                totalPercent = timeProgress;
            } else {
                // Nếu chưa scroll hết, tối đa chỉ được 50%
                totalPercent = Math.min(timeProgress, 50);
            }

            setCompletionPercentage(totalPercent);

            if (timeSpent >= MIN_TIME_SECONDS && hasScrolledBottom) {
                setCanComplete(true);
            }
        }
    }, [timeSpent, hasScrolledBottom, currentLesson, isCompleted]);


    // --- 4. YouTube API Logic ---
    useEffect(() => {
        if (!currentLesson || currentLesson.mediaType !== 'video' || isCompleted) return;

        let interval: ReturnType<typeof setInterval>;

        // Load YouTube API Script
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
        }

        const videoId = getYouTubeId(currentLesson.documentUrl || '');

        const onPlayerStateChange = (event: any) => {
             // 1 = Playing
             if (event.data === window.YT.PlayerState.PLAYING) {
                 interval = setInterval(() => {
                     const currentTime = event.target.getCurrentTime();
                     const duration = event.target.getDuration();
                     if (duration > 0) {
                         const percent = (currentTime / duration) * 100;
                         setCompletionPercentage(percent);
                         
                         // Tự động hoàn thành khi xem > 90%
                         if (percent > 90 && !isCompleted) {
                             handleMarkAsComplete(true); // Auto complete
                             clearInterval(interval);
                         }
                     }
                 }, 1000);
             } else {
                 clearInterval(interval);
             }
        };

        const createPlayer = () => {
             if (window.YT && window.YT.Player && playerContainerRef.current) {
                 // Destroy old player instance if exists
                 if (playerRef.current) {
                     try { playerRef.current.destroy(); } catch(e) {}
                 }

                 // Manually create the div element for YT to replace.
                 // This ensures React doesn't manage the replaced node directly.
                 playerContainerRef.current.innerHTML = ''; 
                 const playerElement = document.createElement('div');
                 playerContainerRef.current.appendChild(playerElement);

                 playerRef.current = new window.YT.Player(playerElement, {
                     height: '100%',
                     width: '100%',
                     videoId: videoId,
                     events: {
                         'onStateChange': onPlayerStateChange
                     }
                 });
             }
        };

        if (window.YT && window.YT.Player) {
            createPlayer();
        } else {
            window.onYouTubeIframeAPIReady = createPlayer;
        }

        return () => {
            clearInterval(interval);
            if (playerRef.current) {
                try { playerRef.current.destroy(); } catch(e) {}
            }
        };
    }, [currentLesson, isCompleted]);


    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        if (hasScrolledBottom || !contentRef.current) return;
        
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        // Check if scrolled near bottom (tolerance 50px) or content is short enough to fit
        if (scrollHeight <= clientHeight || scrollTop + clientHeight >= scrollHeight - 50) {
            setHasScrolledBottom(true);
        }
    };

    const handleMarkAsComplete = async (auto: boolean = false) => {
        if (!user || !lessonId) return;
        // Nếu đã hoàn thành rồi thì bỏ qua
        if (isCompleted) return; 
        
        await mockProvider.create<Progress>('progress', {
            studentId: user.id,
            lessonId: lessonId,
            completed: true,
            completedAt: new Date().toISOString()
        });
        
        setIsCompleted(true);
        setCompletionPercentage(100);
        setCanComplete(true);
        
        // Update local progress state to reflect in sidebar immediately
        setProgress(prev => [...prev, {
            id: `temp-${Date.now()}`,
            studentId: user.id,
            lessonId: lessonId,
            completed: true,
            completedAt: new Date().toISOString()
        }]);

        if (auto) {
            // Có thể thêm Toast notification ở đây: "Chúc mừng bạn đã hoàn thành bài học!"
            console.log("Auto completed video lesson");
        }
    };

    const getYouTubeId = (url: string) => {
        if (!url) return '';
        const youtubeRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(youtubeRegExp);
        return (match && match[2].length === 11) ? match[2] : '';
    };

    const toggleTopic = (topicId: string) => {
        setExpandedTopics(prev => {
            const newSet = new Set(prev);
            if (newSet.has(topicId)) newSet.delete(topicId);
            else newSet.add(topicId);
            return newSet;
        });
    };

    // Render logic
    const renderLessonContent = () => {
        if (!currentLesson) return <div>Chọn một bài học để bắt đầu.</div>;

        // LOCKED CONTENT LOGIC
        if (!currentLesson.isFree) {
            return (
                <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white rounded-lg overflow-hidden relative min-h-[400px]">
                    <div className="absolute inset-0 opacity-30 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')" }}></div>
                    <div className="z-10 text-center p-8 max-w-lg">
                        <KeyIcon className="h-16 w-16 mx-auto mb-4 text-yellow-400" />
                        <h2 className="text-3xl font-bold mb-2">Nội dung bị khóa</h2>
                        <p className="text-slate-300 mb-6">Bạn cần đăng ký khóa học "Ngữ Văn 7 Nâng cao" để xem bài giảng này.</p>
                        <button className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transform transition hover:scale-105">
                            MUA NGAY (499,000 VNĐ)
                        </button>
                    </div>
                </div>
            );
        }

        // UNLOCKED CONTENT LOGIC
        return (
            <div className="space-y-6">
                {/* 1. Media Section */}
                {currentLesson.mediaType === 'video' && currentLesson.documentUrl ? (
                    <div className="aspect-video w-full bg-black rounded-lg overflow-hidden shadow-lg relative">
                        {/* Use a container ref for YouTube API to avoid React reconciliation conflicts */}
                        <div ref={playerContainerRef} className="w-full h-full"></div>
                    </div>
                ) : currentLesson.mediaType === 'presentation' && currentLesson.documentUrl ? (
                     <div className="aspect-video w-full bg-slate-100 rounded-lg overflow-hidden shadow-lg border">
                         <iframe src={currentLesson.documentUrl} className="w-full h-full" title="Slide"></iframe>
                    </div>
                ) : (
                    <div className="p-8 bg-sky-50 rounded-lg text-center border border-sky-100 flex flex-col items-center">
                        <BookOpenIcon className="h-12 w-12 text-sky-400 mb-2" />
                        <p className="text-sky-800 font-medium">Bài học lý thuyết / Đọc hiểu</p>
                        <p className="text-sm text-sky-600">Hãy đọc kỹ nội dung bên dưới.</p>
                    </div>
                )}

                {/* 2. Completion Status Bar */}
                <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-slate-700">Tiến độ bài học</h3>
                        <span className="text-sm font-semibold text-sky-600">{Math.round(completionPercentage)}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2.5 mb-4">
                        <div className={`h-2.5 rounded-full transition-all duration-500 ${isCompleted ? 'bg-green-500' : 'bg-sky-600'}`} style={{ width: `${completionPercentage}%` }}></div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="text-sm text-slate-500">
                            {isCompleted ? (
                                <span className="flex items-center text-green-600 font-bold"><AwardIcon className="w-5 h-5 mr-1"/> Bạn đã hoàn thành bài học này!</span>
                            ) : (
                                currentLesson.mediaType === 'video' ? (
                                    <span className="flex items-center"><ClockIcon className="w-4 h-4 mr-1"/> Xem hết video để hoàn thành.</span>
                                ) : (
                                    <span className="flex items-center">
                                        {!hasScrolledBottom ? "⬇️ Hãy đọc và cuộn hết trang" : "✅ Đã đọc hết nội dung"} 
                                        <span className="mx-2">•</span> 
                                        {timeSpent < 15 ? `⏳ Còn ${15 - timeSpent}s` : "✅ Đủ thời gian"}
                                    </span>
                                )
                            )}
                        </div>

                        {currentLesson.mediaType !== 'video' && (
                            <button 
                                onClick={() => handleMarkAsComplete(false)}
                                disabled={!canComplete || isCompleted}
                                className={`px-6 py-2 rounded-md font-bold transition-all shadow-sm flex items-center
                                    ${isCompleted 
                                        ? 'bg-green-100 text-green-700 cursor-default' 
                                        : canComplete 
                                            ? 'bg-sky-600 text-white hover:bg-sky-700 hover:shadow-md transform active:scale-95' 
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    }`}
                            >
                                {isCompleted ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                            </button>
                        )}
                    </div>
                </div>

                {/* 3. Text Content */}
                <div 
                    ref={contentRef}
                    onScroll={handleScroll}
                    className="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-slate-200 max-h-[600px] overflow-y-auto scroll-smooth custom-scrollbar"
                >
                     <h1 className="text-2xl font-bold text-slate-800 mb-6 pb-2 border-b border-slate-100">{currentLesson.title}</h1>
                     <div className="prose max-w-none text-slate-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: currentLesson.content }}></div>
                     {/* Padding bottom to ensure scroll hits bottom comfortably */}
                     <div className="h-10"></div>
                </div>
            </div>
        );
    };

    if (loading) return <div className="flex h-screen items-center justify-center text-slate-500 font-medium">Đang tải dữ liệu khóa học...</div>;

    return (
        <div className="flex flex-col md:flex-row h-screen bg-slate-100 overflow-hidden">
            {/* Sidebar (Curriculum) */}
            <div className="w-full md:w-1/4 bg-white border-r border-slate-200 flex flex-col h-full z-10 shadow-lg">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between">
                         <h2 className="font-bold text-slate-800">Nội dung khóa học</h2>
                         <Link to="/app/dashboard" className="text-xs text-sky-600 hover:underline">Thoát</Link>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{topics.length} chương • {lessons.length} bài học</p>
                    <div className="mt-3 w-full bg-slate-200 rounded-full h-1.5">
                        <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${(progress.length / lessons.length) * 100}%` }}></div>
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                    {topics.map(topic => {
                        const topicLessons = lessons.filter(l => l.topicId === topic.id);
                        if (topicLessons.length === 0) return null;
                        const isExpanded = expandedTopics.has(topic.id);
                        const completedCount = topicLessons.filter(l => progress.some(p => p.lessonId === l.id)).length;

                        return (
                            <div key={topic.id} className="border-b border-slate-100">
                                <button 
                                    onClick={() => toggleTopic(topic.id)}
                                    className="w-full flex justify-between items-center p-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left focus:outline-none"
                                >
                                    <div>
                                        <h3 className="font-semibold text-sm text-slate-700">{topic.name}</h3>
                                        <p className="text-xs text-slate-500 mt-0.5">{completedCount}/{topicLessons.length} hoàn thành</p>
                                    </div>
                                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-slate-400 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                
                                {isExpanded && (
                                    <ul className="bg-white">
                                        {topicLessons.map(lesson => {
                                            const isActive = currentLesson?.id === lesson.id;
                                            const isLessonDone = progress.some(p => p.lessonId === lesson.id);
                                            const isLocked = !lesson.isFree;

                                            return (
                                                <li key={lesson.id}>
                                                    <Link 
                                                        to={`/app/lessons/${lesson.id}`}
                                                        className={`flex items-center p-3 border-l-4 transition-colors hover:bg-slate-50 ${isActive ? 'border-sky-600 bg-sky-50' : 'border-transparent'}`}
                                                    >
                                                        <div className="mr-3 flex-shrink-0">
                                                            {isLocked ? (
                                                                <KeyIcon className="h-4 w-4 text-slate-400" />
                                                            ) : isLessonDone ? (
                                                                <div className="h-5 w-5 rounded-full bg-green-500 flex items-center justify-center shadow-sm">
                                                                     <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                                                                </div>
                                                            ) : (
                                                                <div className="h-5 w-5 rounded-full border-2 border-slate-300"></div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-sm font-medium truncate ${isActive ? 'text-sky-700' : 'text-slate-700'}`}>{lesson.title}</p>
                                                            <div className="flex items-center mt-1">
                                                                <span className="text-xs text-slate-400 flex items-center">
                                                                    {lesson.mediaType === 'video' ? '📺' : '📄'} {lesson.duration || '05:00'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Main Content (Player) */}
            <div className="flex-1 h-full overflow-y-auto bg-slate-100 relative flex flex-col">
                <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm z-10 sticky top-0">
                    <div className="flex items-center w-full">
                         <div className="mr-4 md:hidden">
                             {/* Mobile Menu Trigger could go here */}
                         </div>
                         <h1 className="text-lg font-bold text-slate-800 truncate flex-1">{currentLesson?.title || 'Chi tiết bài học'}</h1>
                         
                         {/* Next/Prev Navigation Buttons Placeholder */}
                         <div className="flex space-x-2">
                             <button className="p-2 rounded-full hover:bg-slate-100 text-slate-400 disabled:opacity-30" disabled>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                             </button>
                             <button className="p-2 rounded-full hover:bg-slate-100 text-slate-400 disabled:opacity-30" disabled>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                             </button>
                         </div>
                    </div>
                </div>
                
                <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
                    {renderLessonContent()}
                </div>
            </div>
        </div>
    );
};

export default StudyPage;
