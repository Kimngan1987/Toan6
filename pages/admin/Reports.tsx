
import React, { useEffect, useState, useMemo } from 'react';
import { mockProvider } from '../../core/provider';
import type { User, Lesson, Progress, Assignment, Submission, GamificationProfile, Class } from '../../core/types';
import Card from '../../components/ui/Card';
import { AwardIcon } from '../../components/icons';

interface AtRiskStudent {
    id: string;
    name: string;
    lateSubmissions: number;
    averageGrade: number | null;
    reasons: string[];
}

interface LeaderboardItem {
    studentId: string;
    studentName: string;
    classId: string;
    className: string;
    points: number;
    rank: number;
}

const Reports: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [students, setStudents] = useState<User[]>([]);
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [progress, setProgress] = useState<Progress[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [profiles, setProfiles] = useState<GamificationProfile[]>([]);
    const [classes, setClasses] = useState<Class[]>([]);

    // UI State
    const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [studentData, lessonData, progressData, assignmentData, submissionData, profileData, classData] = await Promise.all([
                mockProvider.getList<User>('users').then(users => users.filter(u => u.role === 'student')),
                mockProvider.getList<Lesson>('lessons'),
                mockProvider.getList<Progress>('progress'),
                mockProvider.getList<Assignment>('assignments'),
                mockProvider.getList<Submission>('submissions'),
                mockProvider.getList<GamificationProfile>('gamification_profiles'),
                mockProvider.getList<Class>('classes')
            ]);
            setStudents(studentData);
            setLessons(lessonData);
            setProgress(progressData);
            setAssignments(assignmentData);
            setSubmissions(submissionData);
            setProfiles(profileData);
            setClasses(classData);
            setLoading(false);
        };
        fetchData();
    }, []);

    const reportData = useMemo(() => {
        if (loading || students.length === 0) {
            return {
                lessonCompletionRate: 0,
                onTimeSubmissionRate: 0,
                atRiskStudents: [],
                leaderboard: []
            };
        }

        // --- Lesson Completion ---
        const publishedLessons = lessons.filter(l => l.status === 'published');
        const totalPossibleCompletions = students.length * publishedLessons.length;
        const actualCompletions = progress.filter(p => p.completed).length;
        const lessonCompletionRate = totalPossibleCompletions > 0 ? (actualCompletions / totalPossibleCompletions) * 100 : 0;

        // --- On-Time Submissions ---
        let onTimeSubmissionsCount = 0;
        submissions.forEach(sub => {
            const assignment = assignments.find(a => a.id === sub.assignmentId);
            if (assignment && new Date(sub.submittedAt) <= new Date(assignment.dueDate)) {
                onTimeSubmissionsCount++;
            }
        });
        const onTimeSubmissionRate = submissions.length > 0 ? (onTimeSubmissionsCount / submissions.length) * 100 : 0;

        // --- At-Risk Students ---
        const gradedSubmissions = submissions.filter(s => s.grade !== undefined);
        const classTotalGrades = gradedSubmissions.reduce((acc, sub) => acc + (sub.grade || 0), 0);
        const classAverageGrade = gradedSubmissions.length > 0 ? classTotalGrades / gradedSubmissions.length : 0;
        
        const atRiskStudents: AtRiskStudent[] = students.map(student => {
            const studentSubmissions = submissions.filter(s => s.studentId === student.id);
            let lateSubmissionsCount = 0;
            studentSubmissions.forEach(sub => {
                const assignment = assignments.find(a => a.id === sub.assignmentId);
                if (assignment && new Date(sub.submittedAt) > new Date(assignment.dueDate)) {
                    lateSubmissionsCount++;
                }
            });

            const studentGradedSubmissions = studentSubmissions.filter(s => s.grade !== undefined);
            const studentTotalGrades = studentGradedSubmissions.reduce((acc, sub) => acc + (sub.grade || 0), 0);
            const studentAverageGrade = studentGradedSubmissions.length > 0 ? studentTotalGrades / studentGradedSubmissions.length : null;

            const reasons: string[] = [];
            if (lateSubmissionsCount > 2) {
                reasons.push(`${lateSubmissionsCount} bài nộp muộn`);
            }
            if (studentAverageGrade !== null && classAverageGrade > 0 && studentAverageGrade < classAverageGrade) {
                reasons.push(`Điểm TB thấp (${studentAverageGrade.toFixed(1)})`);
            }

            return {
                id: student.id,
                name: student.name,
                lateSubmissions: lateSubmissionsCount,
                averageGrade: studentAverageGrade,
                reasons,
            };
        }).filter(s => s.reasons.length > 0);

        // --- Leaderboard Logic ---
        const leaderboard: LeaderboardItem[] = students.map(student => {
            const profile = profiles.find(p => p.studentId === student.id);
            const studentClass = classes.find(c => c.id === student.classId);
            return {
                studentId: student.id,
                studentName: student.name,
                classId: student.classId || '',
                className: studentClass ? studentClass.name : 'Chưa xếp lớp',
                points: profile ? profile.points : 0,
                rank: 0 // placeholder
            };
        })
        .sort((a, b) => b.points - a.points)
        .map((item, index) => ({ ...item, rank: index + 1 }));

        return {
            lessonCompletionRate,
            onTimeSubmissionRate,
            atRiskStudents,
            leaderboard,
        };

    }, [loading, students, lessons, progress, assignments, submissions, profiles, classes]);

    // Filter Leaderboard based on selection
    const filteredLeaderboard = useMemo(() => {
        if (selectedClassFilter === 'all') return reportData.leaderboard;
        // Re-rank after filtering? Usually simpler to just show filtered list but keep original global rank or re-rank locally. 
        // Let's re-rank for the specific class context.
        return reportData.leaderboard
            .filter(item => item.classId === selectedClassFilter)
            .map((item, index) => ({...item, rank: index + 1}));
    }, [reportData.leaderboard, selectedClassFilter]);

    if (loading) return <div>Đang tải báo cáo...</div>;

    return (
        <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-6">Báo cáo & Thống kê</h1>
            
            {/* Top Stats */}
            <Card title="Tổng quan Lớp học">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h4 className="font-semibold text-slate-600 mb-2">Tỷ lệ hoàn thành bài giảng</h4>
                        <div className="w-full bg-slate-200 rounded-full h-4">
                            <div 
                                className="bg-sky-600 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold" 
                                style={{ width: `${reportData.lessonCompletionRate.toFixed(0)}%` }}>
                                {reportData.lessonCompletionRate.toFixed(0)}%
                            </div>
                        </div>
                    </div>
                    <div>
                        <h4 className="font-semibold text-slate-600 mb-2">Tỷ lệ nộp bài đúng hạn</h4>
                        <div className="w-full bg-slate-200 rounded-full h-4">
                            <div 
                                className="bg-green-600 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold" 
                                style={{ width: `${reportData.onTimeSubmissionRate.toFixed(0)}%` }}>
                                {reportData.onTimeSubmissionRate.toFixed(0)}%
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                {/* Leaderboard Section */}
                <div className="h-full">
                    <Card className="h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                             <h3 className="text-lg font-semibold text-slate-700 flex items-center">
                                <AwardIcon className="w-6 h-6 text-yellow-500 mr-2"/>
                                Bảng xếp hạng thi đua
                             </h3>
                             <select 
                                value={selectedClassFilter} 
                                onChange={(e) => setSelectedClassFilter(e.target.value)}
                                className="text-sm border-slate-300 rounded-md shadow-sm focus:border-sky-500 focus:ring focus:ring-sky-200 focus:ring-opacity-50"
                             >
                                 <option value="all">Tất cả các lớp</option>
                                 {classes.map(c => (
                                     <option key={c.id} value={c.id}>{c.name}</option>
                                 ))}
                             </select>
                        </div>
                        
                        <div className="flex-1 overflow-auto max-h-[400px]">
                            <table className="min-w-full">
                                <thead className="bg-slate-50 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Hạng</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Học sinh</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Lớp</th>
                                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 uppercase">Điểm</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredLeaderboard.map((item) => (
                                        <tr key={item.studentId} className={item.rank <= 3 ? 'bg-yellow-50/50' : ''}>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-slate-600">
                                                {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-800">{item.studentName}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-500">{item.className}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-sky-600 text-right">{item.points}</td>
                                        </tr>
                                    ))}
                                    {filteredLeaderboard.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-8 text-center text-slate-500 text-sm">Chưa có dữ liệu xếp hạng.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>

                {/* At Risk Students Section */}
                <div className="h-full">
                    <Card title="Học sinh cần chú ý" className="h-full flex flex-col">
                         {reportData.atRiskStudents.length > 0 ? (
                            <ul className="divide-y divide-slate-200 overflow-auto max-h-[400px]">
                               {reportData.atRiskStudents.map(student => (
                                   <li key={student.id} className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center">
                                       <span className="font-medium text-slate-800 mb-2 sm:mb-0">{student.name}</span>
                                       <div className="flex flex-wrap gap-2 justify-end">
                                            {student.reasons.map((reason, index) => (
                                                <span key={index} className="px-2 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800 whitespace-nowrap">
                                                    {reason}
                                                </span>
                                            ))}
                                       </div>
                                   </li>
                               ))}
                            </ul>
                         ) : (
                             <div className="flex-1 flex items-center justify-center p-8">
                                <p className="text-center text-slate-500">Không có học sinh nào trong danh sách cần chú ý. Rất tốt!</p>
                             </div>
                         )}
                     </Card>
                </div>
            </div>
        </div>
    );
};

export default Reports;
