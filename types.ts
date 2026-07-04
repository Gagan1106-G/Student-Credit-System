
export enum Role {
  Admin = 'admin',
  Teacher = 'teacher',
  Student = 'student',
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface Student extends User {
  role: Role.Student;
  totalCredits: number;
  department?: string;
  semester?: number;
  usn?: string;
}

export interface Teacher extends User {
  role: Role.Teacher;
  department?: string;
}

export interface Admin extends User {
  role: Role.Admin;
}

export type AnyUser = Student | Teacher | Admin;

export interface Credit {
  id: string;
  teacherId: string;
  studentId: string;
  points: number;
  reason: string;
  date: string;
  documentName?: string;
  documentType?: string;
  documentContent?: string;
}

export enum DiscountType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
}

export interface Reward {
  id: string;
  name: string;
  costInCredits: number;
  description: string;
  discountType: DiscountType;
  discountValue: number; // The percentage (e.g., 10) or the fixed amount
}

export interface Redemption {
  id: string;
  studentId: string;
  rewardId: string;
  date: string;
  couponId: string;
  utr?: string;
}

export enum CouponStatus {
  UNREDEEMED = 'UNREDEEMED',
  REDEEMED = 'REDEEMED',
}

export interface Coupon {
  id: string;
  code: string;
  studentId: string;
  rewardId: string;
  date: string;
  status: CouponStatus;
}

export interface PaymentResult {
  success: boolean;
  error: string | null;
  finalAmount: number;
  discountApplied: number;
  utr: string | null;
}