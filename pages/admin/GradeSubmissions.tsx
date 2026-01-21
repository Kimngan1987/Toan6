
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { mockProvider } from '../../core/provider';
import type { Assignment, Submission, User } from '../../core/types';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import { FileTextIcon, StarIcon } from '../../components/icons';

const GradeSubmissions: React.FC = () => {
    const { assignmentId } = useParams<{ assignmentId: string }>();
    const [assignment, setAssignment] = useState<Assignment | null>(null);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [students, setStudents] = useState<User[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentSubmission, setCurrentSubmission] = useState<Submission | null>(null);
    const [grade, setGrade] = useState<number>(0);
    const [feedback, setFeedback] = useState('');

    const fetchAllData = async () => {
        if (!assignmentId) return;
        const assignmentData = await mockProvider.getOne<Assignment>('assignments', assignmentId);
        const allSubmissions = await mockProvider.getList<Submission>('submissions');
        const studentData = await mockProvider.getList<User>('users');
        
        setAssignment(assignmentData || null);
        setSubmissions(allSubmissions.filter(s => s.assignmentId === assignmentId));
        setStudents(studentData.filter(u => u.role === 'student'));
    };
    
    useEffect(() => {
        fetchAllData();
    }, [assignmentId]);

    const getStudentName = (studentId: string) => students.find(s => s.id === studentId)?.name || 'Không rõ';

    const handleOpenModal = (submission: Submission) => {
        setCurrentSubmission(submission);
        setGrade(submission.grade || 0);
        setFeedback(submission.feedback || '');
        setIsModalOpen(true);
    };

    const handleCloseModal = () => setIsModalOpen(false);

    const handleSaveGrade = async () => {
        if (!currentSubmission) return;
        
        await mockProvider.gradeSubmission(currentSubmission.id, grade, feedback);
        fetchAllData();
        handleCloseModal();
    };

    // --- Embed Logic duplicate for Teacher View ---
    const getEmbedInfo = (url: string) => {
        if (!url) return { type: 'unknown', url: '' };
        const trimmedUrl = url.trim();

        // 1. YouTube
        const youtubeRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const ytMatch = trimmedUrl.match(youtubeRegExp);
        if (ytMatch && ytMatch[2].length === 11) {
            return { type: 'video', url: `https://www.youtube.com/embed/${ytMatch[2]}` };
        }

        // 2. Canva
        if (trimmedUrl.includes('canva.com/design')) {
             const base = trimmedUrl.split('?')[0];
             const cleanBase = base.replace(/\/view$/, "").replace(/\/watch$/, ""); 
             return { type: 'canva', url: `${cleanBase}/view?embed` };
        }

        // 3. Google Drive / Docs / Slides / Sheets
        if (trimmedUrl.includes('docs.google.com') || trimmedUrl.includes('drive.google.com')) {
             let previewUrl = trimmedUrl;
             if (trimmedUrl.includes('/presentation/')) {
                 if (trimmedUrl.includes('/pub')) {
                      return { type: 'gdoc', url: trimmedUrl.replace('/pub', '/embed') };
                 }
                 previewUrl = trimmedUrl.replace(/\/edit.*$/, '/embed?start=false&loop=false&delayms=3000')
                                        .replace(/\/view.*$/, '/embed?start=false&loop=false&delayms=3000')
                                        .replace(/\/mobilepresent.*$/, '/embed?start=false&loop=false&delayms=3000');
                 return { type: 'gdoc', url: previewUrl };
             }
             if (trimmedUrl.includes('drive.google.com/file/d/')) {
                 previewUrl = trimmedUrl.replace(/\/view.*$/, '/preview');
                 return { type: 'gdoc', url: previewUrl };
             }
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

    const renderSubmissionContent = (content: string, type: 'text' | 'file') => {
        if (type === 'text') {
            return <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg whitespace-pre-wrap">{content}</div>;
        } else {
            const { type: embedType, url } = getEmbedInfo(content);
            
            return (
                <div className="space-y-4">
                    <div className="p-3 bg-slate-50 rounded border border-slate-200 flex items-center justify-between">
                         <a href={content} target="_blank" rel="noopener noreferrer" className="text-sky-600 font-medium hover:underline flex items-center truncate max-w-lg">
                            <span className="mr-2">🔗</span> {content}
                        </a>
                        <span className="text-xs text-slate-400">Mở link gốc</span>
                    </div>

                    {embedType !== 'unknown' && embedType !== 'link' && (
                        <div className="bg-white rounded-lg overflow-hidden border border-slate-300 shadow-sm max-w-full">
                            {embedType === 'video' ? (
                                <div className="aspect-video w-full">
                                    <iframe src={url} className="w-full h-full" title="Student Submission" allowFullScreen></iframe>
                                </div>
                            ) : embedType === 'canva' ? (
                                <div className="aspect-video w-full">
                                    <iframe src={url} className="w-full h-full border-none" title="Canva Design" allowFullScreen allow="fullscreen"></iframe>
                                </div>
                            ) : embedType === 'image' ? (
                                <div className="flex justify-center bg-slate-100 p-2">
                                     <img src={url} alt="Student Submission" className="max-w-full h-auto object-contain max-h-[500px]" />
                                </div>
                            ) : embedType === 'gdoc' ? (
                                <div className="aspect-[16/9] w-full">
                                    <iframe src={url} className="w-full h-full" title="Document Preview" allow="autoplay"></iframe>
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>
            );
        }
    };

    if (!assignment) return <div>Đang tải...</div>;

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <Link to="/admin/assignments" className="text-sky-600 hover:underline text-sm mb-2 inline-block">&larr; Quay lại danh sách</Link>
                    <h1 className="text-2xl font-bold text-slate-800">Chấm bài: {assignment.title}</h1>
                </div>
                <div className="text-right">
                    <span className="block text-sm text-slate-500">Đã nộp: {submissions.length}</span>
                    <span className="block text-sm text-slate-500">Chưa chấm: {submissions.filter(s => s.status === 'submitted').length}</span>
                </div>
            </div>

            {/* Submissions Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Học sinh</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Thời gian nộp</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Trạng thái</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Điểm số</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Hành động</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {submissions.map(sub => (
                            <tr key={sub.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{getStudentName(sub.studentId)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                    {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                                    {new Date(sub.submittedAt) > new Date(assignment.dueDate) && <span className="ml-2 text-xs text-red-600 font-bold">(Muộn)</span>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    {sub.status === 'graded' 
                                        ? <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Đã chấm</span> 
                                        : <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Chờ chấm</span>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-800">{sub.grade !== undefined ? sub.grade : '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onClick={() => handleOpenModal(sub)} className="text-sky-600 hover:text-sky-900 bg-sky-50 px-3 py-1.5 rounded border border-sky-200">
                                        {sub.status === 'graded' ? 'Sửa điểm' : 'Chấm bài'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {submissions.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-10 text-center text-slate-500">Chưa có bài nộp nào.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Grading Modal */}
            {isModalOpen && currentSubmission && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={`Chấm bài: ${getStudentName(currentSubmission.studentId)}`}>
                     <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Assignment Details */}
                        <div className="p-3 bg-slate-100 rounded text-sm text-slate-600 mb-4">
                            <p><strong>Yêu cầu đề bài:</strong> {assignment.description}</p>
                            <p className="mt-2 text-amber-700"><strong>Tiêu chí (Rubric):</strong> <pre className="whitespace-pre-wrap font-sans inline">{assignment.rubric}</pre></p>
                        </div>

                        {/* Student Submission Content */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Bài làm của học sinh</label>
                            {renderSubmissionContent(currentSubmission.content, assignment.type)}
                        </div>
                        
                        <div className="border-t pt-4 mt-4">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-1">
                                    <label className="block text-sm font-medium text-slate-700">Điểm số (Max: {assignment.maxPoints})</label>
                                    <input 
                                        type="number" 
                                        value={grade} 
                                        onChange={e => setGrade(Number(e.target.value))} 
                                        max={assignment.maxPoints}
                                        min={0}
                                        className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-sky-500 focus:border-sky-500 font-bold text-lg"
                                    />
                                </div>
                                <div className="col-span-2">
                                     <label className="block text-sm font-medium text-slate-700">Nhận xét / Góp ý</label>
                                     <textarea 
                                        value={feedback} 
                                        onChange={e => setFeedback(e.target.value)} 
                                        rows={3}
                                        className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                                        placeholder="Nhập nhận xét chi tiết..."
                                     ></textarea>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end pt-4">
                            <button onClick={handleCloseModal} className="bg-white py-2 px-4 border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 hover:bg-slate-50 mr-3">Hủy</button>
                            <button onClick={handleSaveGrade} className="bg-sky-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-sky-700">Lưu kết quả</button>
                        </div>
                    </div>
                </Modal>
            )}
        </Card>
    );
};

export default GradeSubmissions;
