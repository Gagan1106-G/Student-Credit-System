
import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { Student, Coupon, CouponStatus } from '../../types';
import { CreditCardIcon, ArrowUpIcon, ArrowDownIcon, ClipboardCopyIcon } from '../common/Icons';

const StudentDashboard: React.FC = () => {
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string, coupon?: Coupon } | null>(null);
    const context = useContext(AppContext);
    
    if (!context || !context.loggedInUser) return <p>Loading context...</p>;

    const { loggedInUser, rewards, credits, redemptions, teachers, redeemReward, coupons } = context;
    const student = loggedInUser as Student;

    const handleRedeem = (rewardId: string) => {
        const { coupon, error } = redeemReward(student.id, rewardId);
        if (error) {
            setFeedback({ type: 'error', message: error });
        } else if (coupon) {
            const rewardName = rewards.find(r => r.id === rewardId)?.name;
            setFeedback({ type: 'success', message: `Successfully redeemed "${rewardName}"!`, coupon });
        }
        setTimeout(() => setFeedback(null), 10000);
    };

    const transactionHistory = useMemo(() => {
        const creditHistory = credits
            .filter(c => c.studentId === student.id)
            .map(c => {
                const teacherName = teachers.find(t => t.id === c.teacherId)?.name || 'Unknown Teacher';
                const displayTeacherName = teacherName !== 'Unknown Teacher' && !teacherName.toLowerCase().startsWith('prof.')
                    ? `Prof. ${teacherName}`
                    : teacherName;

                return {
                    type: 'credit' as const,
                    date: new Date(c.date),
                    description: c.reason,
                    teacherName: displayTeacherName,
                    amount: c.points
                };
            });

        const redemptionHistory = redemptions
            .filter(r => r.studentId === student.id)
            .map(r => {
                const rewardName = rewards.find(rw => rw.id === r.rewardId)?.name || 'Unknown Reward';
                const description = r.utr ? `${rewardName} - UTR: ${r.utr}` : rewardName;
                
                return {
                    type: 'redemption' as const,
                    date: new Date(r.date),
                    description,
                    amount: rewards.find(rw => rw.id === r.rewardId)?.costInCredits || 0
                }
            });
        
        return [...creditHistory, ...redemptionHistory].sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [credits, redemptions, student.id, teachers, rewards]);
    
    const activeCoupons = useMemo(() => {
        return coupons
            .filter(c => c.studentId === student.id && c.status === CouponStatus.UNREDEEMED)
            .map(c => {
                const reward = rewards.find(r => r.id === c.rewardId);
                return { ...c, rewardName: reward?.name || 'Unknown Reward' };
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [coupons, student.id, rewards]);


    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-brand-dark">Hi, {student.name}!</h2>
                <p className="text-slate-600 mt-1">Welcome to your credit dashboard.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center md:text-left">
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-sm text-slate-500 font-medium">USN</p>
                    <p className="text-lg font-bold text-brand-dark mt-1">{student.usn || 'N/A'}</p>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-sm text-slate-500 font-medium">Department</p>
                    <p className="text-lg font-bold text-brand-dark mt-1">{student.department || 'N/A'}</p>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-sm text-slate-500 font-medium">Semester</p>
                    <p className="text-lg font-bold text-brand-dark mt-1">{student.semester || 'N/A'}</p>
                </div>
            </div>

            <div className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white p-6 rounded-xl shadow-lg flex items-center justify-between">
                <div>
                    <p className="text-lg text-indigo-200">Your Credit Balance</p>
                    <p className="text-5xl font-extrabold">{student.totalCredits}</p>
                </div>
                <CreditCardIcon className="h-20 w-20 text-indigo-300 opacity-50" />
            </div>

             {feedback && (
                <div className={`p-4 rounded-md ${feedback.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    <p>{feedback.message}</p>
                    {feedback.type === 'success' && feedback.coupon && (
                        <div className="mt-3 bg-white p-3 rounded-md border border-emerald-200">
                            <p className="font-semibold text-sm text-emerald-900">Your single-use coupon code:</p>
                            <div className="flex items-center justify-between mt-2">
                                <code className="text-lg font-bold text-brand-primary tracking-widest bg-slate-100 px-3 py-1 rounded">{feedback.coupon.code}</code>
                                <button 
                                    onClick={() => navigator.clipboard.writeText(feedback.coupon!.code)}
                                    className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand-primary font-semibold transition-colors"
                                    title="Copy code"
                                >
                                    <ClipboardCopyIcon className="h-5 w-5" />
                                    Copy
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <h3 className="text-xl font-semibold mb-4 text-brand-dark">Redeem Rewards</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {rewards.map(reward => (
                            <div key={reward.id} className="bg-white p-5 rounded-lg shadow-md flex flex-col justify-between">
                                <div>
                                    <div className="flex items-start justify-between">
                                        <h4 className="text-lg font-bold text-brand-dark">{reward.name}</h4>
                                        <div className="flex items-center gap-1 text-amber-500 font-bold bg-amber-100 px-2 py-1 rounded-full text-sm">
                                            <CreditCardIcon className="h-4 w-4" />
                                            <span>{reward.costInCredits}</span>
                                        </div>
                                    </div>
                                    <p className="text-slate-600 mt-2 text-sm">{reward.description}</p>
                                </div>
                                <button 
                                    onClick={() => handleRedeem(reward.id)}
                                    disabled={student.totalCredits < reward.costInCredits}
                                    className="mt-4 w-full bg-brand-accent text-white font-semibold py-2 px-4 rounded-lg hover:bg-emerald-600 transition disabled:bg-slate-300 disabled:cursor-not-allowed">
                                    Redeem
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="lg:col-span-1">
                     <h3 className="text-xl font-semibold mb-4 text-brand-dark">Transaction History</h3>
                     <div className="bg-white p-4 rounded-lg shadow-md max-h-96 overflow-y-auto">
                        <ul className="divide-y divide-slate-200">
                           {transactionHistory.map((item, index) => (
                               <li key={index} className="py-4 flex items-center">
                                   <div className={`mr-4 p-2 rounded-full ${item.type === 'credit' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                                       {item.type === 'credit' ? <ArrowUpIcon className="h-5 w-5"/> : <ArrowDownIcon className="h-5 w-5"/>}
                                   </div>
                                   <div className="flex-1">
                                       <p className="text-sm font-medium text-slate-900">{item.description}</p>
                                       <p className="text-xs text-slate-500">
                                            {item.type === 'credit' ? `From: ${item.teacherName}` : 'Redeemed'} on {item.date.toLocaleDateString()}
                                       </p>
                                   </div>
                                   <div className={`font-bold text-sm ${item.type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                                       {item.type === 'credit' ? '+' : '-'}{item.amount}
                                   </div>
                               </li>
                           ))}
                        </ul>
                     </div>
                </div>
                {activeCoupons.length > 0 && (
                    <div className="lg:col-span-3">
                        <h3 className="text-xl font-semibold mb-4 text-brand-dark">My Active Coupons</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {activeCoupons.map(coupon => (
                                <div key={coupon.id} className="bg-white p-5 rounded-lg shadow-md border-l-4 border-brand-accent">
                                    <h4 className="text-lg font-bold text-brand-dark">{coupon.rewardName}</h4>
                                    <p className="text-xs text-slate-500 mt-1">Redeemed on {new Date(coupon.date).toLocaleDateString()}</p>
                                    <div className="flex items-center justify-between mt-4 bg-slate-50 p-2 rounded">
                                    <code className="text-md font-bold text-brand-primary tracking-wider">{coupon.code}</code>
                                    <button 
                                        onClick={() => navigator.clipboard.writeText(coupon.code)}
                                        className="text-slate-500 hover:text-brand-primary"
                                        title="Copy code"
                                    >
                                        <ClipboardCopyIcon className="h-5 w-5" />
                                    </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentDashboard;