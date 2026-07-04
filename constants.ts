
import { Role, Student, Teacher, Admin, Reward, Credit, Redemption, Coupon, DiscountType } from './types';

export const ADMINS: Admin[] = [
  { id: 'admin1', name: 'Dr. Admin', email: 'admin@campus.edu', password: 'password', role: Role.Admin },
];

export const TEACHERS: Teacher[] = [
  { id: 'teacher1', name: 'Prof. Davis', email: 'teacher@campus.edu', password: 'password', role: Role.Teacher, department: 'Computer Science' },
];

export const STUDENTS: Student[] = [
  { id: 'student1', name: 'Alice Johnson', email: 'student@campus.edu', password: 'password', role: Role.Student, totalCredits: 150, department: 'Computer Science', semester: 5, usn: '1CS21CS001' },
  { id: 'student2', name: 'Bob Williams', email: 'student2@campus.edu', password: 'password', role: Role.Student, totalCredits: 75, department: 'Mechanical Engineering', semester: 3, usn: '1ME22ME002' },
];

export const REWARDS: Reward[] = [
  { id: 'reward1', name: 'Canteen Discount (10%)', costInCredits: 50, description: 'Get a 10% discount on your next canteen purchase.', discountType: DiscountType.PERCENTAGE, discountValue: 10 },
  { id: 'reward2', name: 'Free Xerox (25 units)', costInCredits: 25, description: 'Get a fixed discount for photocopying at the campus store.', discountType: DiscountType.FIXED, discountValue: 25 },
  { id: 'reward3', name: 'Library Late Fee Waiver', costInCredits: 100, description: 'Waive one late fee for a returned library book.', discountType: DiscountType.FIXED, discountValue: 100 },
];

export const CREDITS: Credit[] = [
    {id: 'c1', teacherId: 'teacher1', studentId: 'student1', points: 20, reason: 'Excellent project submission', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()},
    {id: 'c2', teacherId: 'teacher1', studentId: 'student2', points: 15, reason: 'Volunteering for campus event', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()},
    {id: 'c3', teacherId: 'teacher1', studentId: 'student1', points: 10, reason: 'Helping a classmate', date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()},
];

export const REDEMPTIONS: Redemption[] = [];

export const COUPONS: Coupon[] = [];