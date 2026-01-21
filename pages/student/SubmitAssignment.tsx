
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { mockProvider } from '../../core/provider';
import type { Assignment, Submission } from '../../core/types';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/ui/Card';
import { UploadIcon, FileTextIcon, StarIcon } from '../../components/icons';

const SubmitAssignment: React.FC = () => {
    const { assignmentId } = useParams<{ assignmentId: string }>();
    const { user } = useAuth();
    const navigate = useNavigate();
    
    const [assignment, setAssignment] = useState<Assignment | null>(null);
    const [submission, setSubmission] = useState<Submission | null>(null);
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const isOverdue = assignment ? new Date(assignment.dueDate) < new Date() : false;

    useEffect(() => {
        if (!assignmentId || !user) return;
        const fetchData = async () => {
            setIsLoading(true);
            const assignmentData = await mockProvider.getOne<Assignment>('assignments', assignmentId);
            const mySubmissions = await mockProvider.getList<Submission>('submissions');
            
            setAssignment(assignmentData || null);
            const existingSubmission = mySubmissions.find(s => s.studentId === user.id && s.assignmentId === assignmentId);
            setSubmission(existingSubmission || null);
            if (existingSubmission) {
                setContent(existingSubmission.content);
            }

            setIsLoading(false);
        };
        fetchData();
    }, [assignmentId, user]);
    
    const handleSubmit = async () => {
        if (!user || !assignmentId || !content.trim()) {
            alert('Vui lòng nhập nội dung bài làm.');
            return;
        };
        
        await mockProvider.submitAssignment({
            assignmentId,
            studentId: user.id,
            content,
            status: 'submitted',
        });
        alert('Nộp bài thành công!');
        navigate('/app/assignments');
    };

    // --- Helper functions for Embed/Preview ---
    const getEmbedInfo = (url: string) => {
        if (!url) return { type: 'unknown', url: '' };
        const trimmedUrl = url.trim();

        // 1. YouTube
        const youtubeRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const ytMatch = trimmedUrl.match(youtubeRegExp);
        if (ytMatch && ytMatch[2].length === 11) {
            return { type: 'video', url: `https://www.youtube.com/embed/${ytMatch[2]}` };
        }

        // 2. Canva (Design View Links)
        // Link mẫu: https://www.canva.com/design/DAG.../view
        if (trimmedUrl.includes('canva.com/design')) {
             const base = trimmedUrl.split('?')[0];
             // Đảm bảo kết thúc bằng /view?embed
             const cleanBase = base.replace(/\/view$/, "").replace(/\/watch$/, ""); 
             return { type: 'canva', url: `${cleanBase}/view?embed` };
        }

        // 3. Google Drive / Docs / Slides / Sheets
        if (trimmedUrl.includes('docs.google.com') || trimmedUrl.includes('drive.google.com')) {
             let previewUrl = trimmedUrl;

             // Google Slides (Presentation)
             if (trimmedUrl.includes('/presentation/')) {
                 if (trimmedUrl.includes('/pub')) {
                      // Link "Publish to web" -> Chuyển sang /embed
                      return { type: 'gdoc', url: trimmedUrl.replace('/pub', '/embed') };
                 }
                 // Link edit/view thường -> Chuyển sang /embed
                 previewUrl = trimmedUrl.replace(/\/edit.*$/, '/embed?start=false&loop=false&delayms=3000')
                                        .replace(/\/view.*$/, '/embed?start=false&loop=false&delayms=3000')
                                        .replace(/\/mobilepresent.*$/, '/embed?start=false&loop=false&delayms=3000');
                 return { type: 'gdoc', url: previewUrl };
             }

             // Google Drive File (Video/PDF...)
             if (trimmedUrl.includes('drive.google.com/file/d/')) {
                 // https://drive.google.com/file/d/XXXX/view?usp=sharing -> /preview
                 previewUrl = trimmedUrl.replace(/\/view.*$/, '/preview');
                 return { type: 'gdoc', url: previewUrl };
             }

             // Google Docs / Sheets
             if (!trimmedUrl.includes('/preview') && !trimmedUrl.includes('/embed') && !trimmedUrl.includes('/pub')) {
                 previewUrl = trimmedUrl.replace(/\/edit.*$/, '/preview').replace(/\/view.*$/, '/preview');
             }
             return { type: 'gdoc', url: previewUrl };
        }

        // 4. Image extensions
        if (/\.(jpeg|jpg|gif|png|webp|bmp|svg)($|\?)/i.test(trimmedUrl)) {
            return { type: 'image', url: trimmedUrl };
        }

        return { type: 'link', url: trimmedUrl };
    };

    const renderEmbedContent = (urlInput: string, isPreview: boolean = false) => {
        const { type, url } = getEmbedInfo(urlInput);

        if (!urlInput) return null;

        if (type === 'unknown' || type === 'link') {
            if (isPreview) {
                 return (
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded text-sm text-slate-500 flex items-center">
                        <span className="mr-2 text-xl">🔗</span> 
                        <div>
                            <p className="font-semibold text-slate-700">Liên kết ngoài</p>
                            <p>Hệ thống sẽ lưu liên kết này. Giáo viên sẽ mở trong tab mới để chấm.</p>
                        </div>
                    </div>
                 );
            }
            return null;
        }

        return (
            <div className="mt-4 animate-fade-in-up">
                {isPreview && <p className="text-xs font-bold text-slate-500 uppercase mb-2">Xem trước nội dung hiển thị:</p>}
                
                <div className="bg-white rounded-lg overflow-hidden border border-slate-300 shadow-sm max-w-4xl ring-4 ring-slate-50 mx-auto">
                    {type === 'video' ? (
                        <div className="aspect-video w-full">
                            <iframe src={url} className="w-full h-full" title="Video Preview" allowFullScreen></iframe>
                        </div>
                    ) : type === 'canva' ? (
                        <div className="aspect-video w-full">
                            <iframe 
                                loading="lazy"
                                src={url} 
                                className="w-full h-full border-none" 
                                title="Canva Design" 
                                allowFullScreen 
                                allow="fullscreen"
                            ></iframe>
                        </div>
                    ) : type === 'image' ? (
                        <div className="flex justify-center bg-slate-100 p-2">
                             <img src={url} alt="Preview" className="max-w-full h-auto object-contain max-h-[500px]" />
                        </div>
                    ) : type === 'gdoc' ? (
                        <div className="aspect-[16/9] w-full">
                            <iframe src={url} className="w-full h-full" title="Document Preview" allow="autoplay"></iframe>
                        </div>
                    ) : null}
                </div>

                {/* Instructional Hint */}
                {(type === 'gdoc' || type === 'canva') && isPreview && (
                    <div className="mt-3 flex items-start p-3 bg-blue-50 text-blue-800 text-sm rounded border border-blue-100">
                        <span className="mr-2 mt-0.5 text-lg">💡</span>
                        <div>
                            <strong>Lưu ý quan trọng:</strong>
                            <ul className="list-disc list-inside mt-1 space-y-1 text-blue-700">
                                <li><strong>Google Docs/Slides/Drive:</strong> Đảm bảo đã bật quyền truy cập <em>"Bất kỳ ai có đường liên kết"</em> (Anyone with the link).</li>
                                <li><strong>Canva:</strong> Sử dụng liên kết "Liên kết xem công khai" (Public view link) hoặc đảm bảo quyền xem đã được mở.</li>
                                <li>Nếu bài xem trước hiển thị yêu cầu đăng nhập hoặc lỗi, nghĩa là bạn chưa mở quyền truy cập đúng cách.</li>
                            </ul>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    if (isLoading) return <div className="p-8 text-center text-slate-500">Đang tải dữ liệu bài tập...</div>;
    if (!assignment) return <div className="p-8 text-center text-red-500">Không tìm thấy bài tập.</div>;

    return (
        <div>
            <Link to="/app/assignments" className="text-sky-600 hover:underline text-sm mb-4 inline-flex items-center">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7 7-7m0 0l7-7m-7 7h18" />
                </svg>
                Quay lại danh sách bài tập
            </Link>

            <div className="bg-white rounded-lg shadow-md border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-slate-100">
                    <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-slate-800">{assignment.title}</h1>
                            <div className="flex items-center mt-2 text-slate-500 text-sm">
                                <span className="mr-4">Hạn nộp: {new Date(assignment.dueDate).toLocaleString('vi-VN')}</span>
                                {isOverdue && <span className="text-red-600 font-semibold bg-red-50 px-2 py-0.5 rounded">Đã quá hạn</span>}
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="block text-xs text-slate-400 uppercase tracking-wider font-semibold">Điểm tối đa</span>
                            <span className="block text-3xl font-black text-sky-600">{assignment.maxPoints}</span>
                        </div>
                    </div>
                </div>

                {/* Assignment Body */}
                <div className="p-6 bg-slate-50/50">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Question Column */}
                        <div className="md:col-span-2 space-y-4">
                            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm">
                                <h3 className="font-bold text-slate-800 flex items-center mb-3 text-sm uppercase tracking-wide">
                                    <FileTextIcon className="w-5 h-5 mr-2 text-sky-600"/>
                                    Đề bài
                                </h3>
                                <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                                    {assignment.description}
                                </div>
                            </div>
                        </div>

                        {/* Rubric Column */}
                        <div className="md:col-span-1">
                            <div className="bg-amber-50 p-5 rounded-lg border border-amber-100 shadow-sm h-full">
                                <h3 className="font-bold text-amber-800 flex items-center mb-3 text-sm uppercase tracking-wide">
                                    <StarIcon className="w-5 h-5 mr-2"/>
                                    Tiêu chí chấm điểm (Rubric)
                                </h3>
                                <div className="text-amber-900 text-sm whitespace-pre-wrap leading-relaxed">
                                    {assignment.rubric || 'Chưa có tiêu chí cụ thể.'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Submission Section */}
                <div className="p-6 border-t border-slate-200 bg-white">
                    <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center">
                        <UploadIcon className="w-6 h-6 mr-2 text-sky-600"/>
                        Bài làm của bạn
                    </h2>
                    
                    {submission ? (
                        /* --- STATE: ALREADY SUBMITTED --- */
                        <div className="animate-fade-in">
                            {submission.status === 'graded' ? (
                                <div className="mb-6 p-6 bg-green-50 border border-green-200 rounded-xl shadow-sm relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-10">
                                        <StarIcon className="w-32 h-32 text-green-600"/>
                                    </div>
                                    <div className="relative z-10">
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="font-bold text-green-800 text-lg">Kết quả chấm điểm</h3>
                                            <span className="bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase shadow-sm">Đã chấm</span>
                                        </div>
                                        <div className="flex items-end space-x-2 mb-4">
                                            <span className="text-5xl font-black text-green-700 leading-none">{submission.grade}</span>
                                            <span className="text-lg text-green-600 font-medium mb-1">/ {assignment.maxPoints} điểm</span>
                                        </div>
                                        <div className="bg-white/80 backdrop-blur-sm p-4 rounded-lg border border-green-100">
                                            <p className="text-xs font-bold text-green-800 uppercase mb-1">Nhận xét của giáo viên:</p>
                                            <p className="text-slate-800 italic">"{submission.feedback || 'Không có nhận xét.'}"</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className="h-2 w-2 bg-yellow-400 rounded-full mr-3 animate-pulse"></div>
                                        <span className="font-semibold text-yellow-800">Bài đã được nộp thành công và đang chờ chấm.</span>
                                    </div>
                                    <span className="text-sm text-yellow-600 hidden sm:block">Nộp lúc: {new Date(submission.submittedAt).toLocaleString('vi-VN')}</span>
                                </div>
                            )}

                            <div className="space-y-2">
                                <p className="text-sm font-bold text-slate-700">Nội dung đã nộp:</p>
                                
                                {assignment.type === 'file' ? (
                                    <div className="space-y-3">
                                        <div className="p-3 bg-slate-50 rounded border border-slate-200 flex items-center justify-between">
                                            <a href={submission.content} target="_blank" rel="noopener noreferrer" className="text-sky-600 font-medium hover:underline truncate mr-4 flex-1 flex items-center">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                </svg>
                                                {submission.content}
                                            </a>
                                            <span className="text-xs text-slate-400 whitespace-nowrap">Click để mở</span>
                                        </div>
                                        {/* Render Preview of Submitted Content */}
                                        {renderEmbedContent(submission.content, false)}
                                    </div>
                                ) : (
                                    <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg whitespace-pre-wrap font-medium text-slate-700 shadow-inner min-h-[100px]">
                                        {submission.content}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : isOverdue ? (
                        /* --- STATE: OVERDUE --- */
                        <div className="p-10 text-center bg-red-50 border border-red-200 rounded-xl flex flex-col items-center">
                            <div className="p-4 rounded-full bg-red-100 mb-4">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-red-800">Đã quá hạn nộp bài</h3>
                            <p className="text-red-600 mt-2 max-w-md">Hạn chót là {new Date(assignment.dueDate).toLocaleString('vi-VN')}. Hiện tại hệ thống đã khóa chức năng nộp bài.</p>
                        </div>
                    ) : (
                        /* --- STATE: FORM INPUT --- */
                        <div className="space-y-6 animate-fade-in-up">
                            {assignment.type === 'text' ? (
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Nhập nội dung bài làm của bạn</label>
                                    <textarea 
                                        value={content} 
                                        onChange={e => setContent(e.target.value)} 
                                        rows={12} 
                                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all text-slate-800 shadow-sm"
                                        placeholder="Soạn thảo câu trả lời tại đây..."
                                    ></textarea>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Liên kết bài làm (URL)</label>
                                    <p className="text-xs text-slate-500 mb-3 bg-slate-50 p-2 rounded border border-slate-100 inline-block">
                                        Hỗ trợ xem trước: 
                                        <span className="font-semibold text-red-600 mx-1">YouTube</span> • 
                                        <span className="font-semibold text-purple-600 mx-1">Canva</span> • 
                                        <span className="font-semibold text-yellow-600 mx-1">Google Slides/Docs</span> •
                                        <span className="font-semibold text-blue-600 mx-1">Images</span>
                                    </p>
                                    
                                    <div className="flex shadow-sm rounded-md mb-4">
                                        <span className="inline-flex items-center px-4 rounded-l-md border border-r-0 border-slate-300 bg-slate-50 text-slate-500 text-sm font-medium">
                                            https://
                                        </span>
                                        <input 
                                            type="url" 
                                            value={content} 
                                            onChange={e => setContent(e.target.value)} 
                                            className="flex-1 min-w-0 block w-full px-4 py-3 rounded-none rounded-r-md border border-slate-300 focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-slate-800"
                                            placeholder="Dán link bài làm (Google Docs, Slide, YouTube, Canva...)"
                                        />
                                    </div>

                                    {/* Preview Section */}
                                    {content && renderEmbedContent(content, true)}
                                </div>
                            )}

                            <div className="flex items-center justify-end pt-6 border-t border-slate-100">
                                <Link to="/app/assignments" className="mr-6 text-slate-500 hover:text-slate-800 font-medium text-sm transition-colors">Hủy bỏ</Link>
                                <button 
                                    onClick={handleSubmit} 
                                    disabled={!content.trim()}
                                    className="px-8 py-3 bg-sky-600 text-white font-bold rounded-lg hover:bg-sky-700 shadow-lg hover:shadow-xl transform active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                                >
                                    Nộp bài
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default SubmitAssignment;
