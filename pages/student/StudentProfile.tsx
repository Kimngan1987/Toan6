
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { mockProvider } from '../../core/provider';
import type { GamificationProfile, Badge, Class, User } from '../../core/types';
import Card from '../../components/ui/Card';
import { AwardIcon, ClockIcon, StarIcon, UsersIcon } from '../../components/icons';

interface LeaderboardEntry extends GamificationProfile {
    studentName: string;
    rank: number;
}

const StudentProfile: React.FC = () => {
    const { user } = useAuth();
    const [profile, setProfile] = useState<GamificationProfile | null>(null);
    const [allBadges, setAllBadges] = useState<Badge[]>([]);
    const [className, setClassName] = useState('Đang tải...');
    
    // Leaderboard State
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [userRank, setUserRank] = useState<number>(0);

    useEffect(() => {
        if (!user) return;
        const fetchData = async () => {
            // Seed Gamification Data if not exists
            mockProvider.seedData(); 

            const [gamificationProfile, badges, classes, allProfiles, allUsers] = await Promise.all([
                mockProvider.getGamificationProfile(user.id),
                mockProvider.getList<Badge>('badges'),
                mockProvider.getList<Class>('classes'),
                mockProvider.getList<GamificationProfile>('gamification_profiles'),
                mockProvider.getList<User>('users')
            ]);
            
            setProfile(gamificationProfile);
            setAllBadges(badges);
            
            const myClass = classes.find(c => c.id === user.classId);
            setClassName(myClass ? myClass.name : 'Chưa xếp lớp');

            // --- Process Leaderboard Logic ---
            const mappedProfiles = allProfiles.map(p => {
                const student = allUsers.find(u => u.id === p.studentId);
                return {
                    ...p,
                    studentName: student ? student.name : 'Học sinh ẩn danh',
                    points: p.points || 0
                };
            });

            // Sort by points descending
            const sortedProfiles = mappedProfiles.sort((a, b) => b.points - a.points);
            
            // Add Rank and slice Top 5
            const rankedProfiles = sortedProfiles.map((p, index) => ({ ...p, rank: index + 1 }));
            setLeaderboard(rankedProfiles.slice(0, 5));

            // Find current user rank
            const myRankIndex = sortedProfiles.findIndex(p => p.studentId === user.id);
            setUserRank(myRankIndex !== -1 ? myRankIndex + 1 : 0);
        };
        fetchData();
    }, [user]);

    if (!user || !profile) return <div>Đang tải hồ sơ...</div>;

    const formatMinutes = (mins: number) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
    };

    const getRankStyle = (rank: number) => {
        switch (rank) {
            case 1: return 'bg-yellow-50 border-yellow-300 text-yellow-800 ring-2 ring-yellow-200'; // Gold
            case 2: return 'bg-slate-50 border-slate-300 text-slate-700'; // Silver
            case 3: return 'bg-orange-50 border-orange-300 text-orange-800'; // Bronze
            default: return 'bg-white border-slate-100 text-slate-600';
        }
    };

    const getRankIcon = (rank: number) => {
        switch (rank) {
            case 1: return <span className="text-2xl">👑</span>;
            case 2: return <span className="text-xl">🥈</span>;
            case 3: return <span className="text-xl">🥉</span>;
            default: return <span className="font-bold text-slate-400">#{rank}</span>;
        }
    };

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-sky-500 to-indigo-600 rounded-lg p-6 text-white shadow-lg flex flex-col md:flex-row items-center md:items-start md:justify-between">
                <div className="flex items-center">
                    <div className="h-20 w-20 rounded-full bg-white text-sky-600 flex items-center justify-center text-3xl font-bold border-4 border-sky-200 shadow-inner">
                        {user.name.charAt(0)}
                    </div>
                    <div className="ml-6 text-center md:text-left">
                        <h1 className="text-3xl font-bold">{user.name}</h1>
                        <div className="flex flex-col md:flex-row items-center mt-2 opacity-90 space-y-1 md:space-y-0 md:space-x-4 text-sm md:text-base">
                            <span className="flex items-center"><UsersIcon className="h-4 w-4 mr-1"/> {className}</span>
                            <span className="hidden md:inline">•</span>
                            <span>Ngày sinh: {new Date(user.dateOfBirth || '').toLocaleDateString('vi-VN')}</span>
                        </div>
                    </div>
                </div>
                {/* Current Rank Badge in Header */}
                <div className="mt-4 md:mt-0 flex flex-col items-center bg-white/10 p-3 rounded-lg backdrop-blur-sm border border-white/20">
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Xếp hạng lớp</span>
                    <span className="text-2xl font-black">{userRank > 0 ? `#${userRank}` : '-'}</span>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-yellow-50 border-yellow-200 transform transition hover:scale-105 duration-200">
                    <div className="flex items-center">
                        <div className="p-3 bg-yellow-100 rounded-full text-yellow-600 shadow-sm">
                            <StarIcon className="h-8 w-8" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm text-slate-500 font-medium uppercase">Điểm tích lũy</p>
                            <p className="text-3xl font-bold text-slate-800">{profile.points}</p>
                        </div>
                    </div>
                </Card>
                <Card className="bg-blue-50 border-blue-200 transform transition hover:scale-105 duration-200">
                    <div className="flex items-center">
                        <div className="p-3 bg-blue-100 rounded-full text-blue-600 shadow-sm">
                            <ClockIcon className="h-8 w-8" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm text-slate-500 font-medium uppercase">Thời gian học tập</p>
                            <p className="text-3xl font-bold text-slate-800">{formatMinutes(profile.studyMinutes)}</p>
                        </div>
                    </div>
                </Card>
                <Card className="bg-purple-50 border-purple-200 transform transition hover:scale-105 duration-200">
                    <div className="flex items-center">
                        <div className="p-3 bg-purple-100 rounded-full text-purple-600 shadow-sm">
                            <AwardIcon className="h-8 w-8" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm text-slate-500 font-medium uppercase">Huy hiệu đạt được</p>
                            <p className="text-3xl font-bold text-slate-800">{profile.earnedBadges.length} / {allBadges.length}</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Main Content Grid: Badges + Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Column: Badges (2/3 width) */}
                <div className="lg:col-span-2">
                    <Card title="Bộ sưu tập Huy hiệu" className="h-full">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {allBadges.map(badge => {
                                const isUnlocked = profile.earnedBadges.includes(badge.id);
                                return (
                                    <div key={badge.id} className={`flex flex-col items-center p-4 rounded-lg border transition-all ${isUnlocked ? 'bg-white border-slate-200 shadow-sm hover:shadow-md' : 'bg-slate-50 border-slate-100 opacity-60 grayscale'}`}>
                                        <div className={`h-14 w-14 rounded-full flex items-center justify-center text-2xl mb-3 shadow-sm ${isUnlocked ? badge.color : 'bg-slate-200'}`}>
                                            {badge.icon}
                                        </div>
                                        <h4 className="font-bold text-slate-800 text-center text-xs sm:text-sm mb-1 line-clamp-2 min-h-[2.5em] flex items-center">{badge.name}</h4>
                                        {isUnlocked ? (
                                            <span className="mt-1 text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">Đã đạt</span>
                                        ) : (
                                            <span className="mt-1 text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Khóa</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </div>

                {/* Right Column: Leaderboard (1/3 width) */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-lg shadow-md border border-slate-200 h-full flex flex-col">
                        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-yellow-50 to-white">
                            <h3 className="text-lg font-bold text-slate-800 flex items-center">
                                <span className="mr-2 text-xl">🏆</span> Bảng Vinh Danh
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">Top 5 học sinh có điểm cao nhất</p>
                        </div>
                        <div className="p-4 flex-1">
                            <div className="space-y-3">
                                {leaderboard.map((entry) => (
                                    <div 
                                        key={entry.studentId} 
                                        className={`flex items-center p-3 rounded-lg border shadow-sm transition-transform hover:scale-[1.02] ${getRankStyle(entry.rank)} ${entry.studentId === user.id ? 'ring-2 ring-sky-400 ring-offset-1' : ''}`}
                                    >
                                        <div className="flex-shrink-0 w-8 text-center">
                                            {getRankIcon(entry.rank)}
                                        </div>
                                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-500 mx-3 text-sm">
                                            {entry.studentName.charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold truncate">
                                                {entry.studentName} {entry.studentId === user.id && <span className="text-xs font-normal text-slate-500">(Bạn)</span>}
                                            </p>
                                        </div>
                                        <div className="flex-shrink-0 text-right">
                                            <p className="text-sm font-black">{entry.points}</p>
                                            <p className="text-[10px] uppercase font-semibold opacity-70">Điểm</p>
                                        </div>
                                    </div>
                                ))}
                                {leaderboard.length === 0 && (
                                    <p className="text-center text-slate-500 text-sm py-4">Chưa có dữ liệu xếp hạng.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Certificates */}
            <Card title="Giấy chứng nhận & Bằng khen">
                {profile.certificates.length > 0 ? (
                    <div className="space-y-4">
                        {profile.certificates.map(cert => (
                            <div key={cert.id} className="flex flex-col md:flex-row border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                                <div className="md:w-1/4 bg-slate-100 flex items-center justify-center p-6">
                                    <AwardIcon className="h-16 w-16 text-sky-600 opacity-50" />
                                </div>
                                <div className="p-6 flex-1 flex flex-col justify-between">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-800 text-sky-700">{cert.title}</h3>
                                        <p className="text-slate-600 mt-2">{cert.description}</p>
                                        <p className="text-sm text-slate-400 mt-1">Ngày cấp: {new Date(cert.issueDate).toLocaleDateString('vi-VN')}</p>
                                    </div>
                                    <div className="mt-4 flex justify-end">
                                        <button className="flex items-center text-sm font-semibold text-sky-600 hover:text-sky-800 border border-sky-600 hover:bg-sky-50 px-4 py-2 rounded transition-colors">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                            </svg>
                                            Tải về
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-10 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                        <AwardIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500 font-medium">Bạn chưa có giấy chứng nhận nào.</p>
                        <p className="text-sm text-slate-400">Hãy hoàn thành tốt các kỳ học để nhận thưởng nhé!</p>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default StudentProfile;
