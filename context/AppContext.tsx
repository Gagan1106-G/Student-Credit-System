import React, { createContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { AnyUser, Role, Student, Teacher, Credit, Reward, Redemption, Coupon, CouponStatus, PaymentResult, DiscountType } from '../types';
import { ADMINS, TEACHERS, STUDENTS, REWARDS, CREDITS, REDEMPTIONS, COUPONS } from '../constants';

// Helper to get item from localStorage
const getStoredItem = <T,>(key: string, defaultValue: T): T => {
    try {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.error(`Error reading from localStorage key “${key}”:`, error);
        return defaultValue;
    }
};

interface AppContextType {
  loggedInUser: AnyUser | null;
  students: Student[];
  teachers: Teacher[];
  rewards: Reward[];
  credits: Credit[];
  redemptions: Redemption[];
  coupons: Coupon[];
  isPaymentModalOpen: boolean;
  openPaymentModal: () => void;
  closePaymentModal: () => void;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  addCredit: (teacherId: string, studentId: string, points: number, reason: string, documentName?: string, documentType?: string, documentContent?: string) => void;
  redeemReward: (studentId: string, rewardId: string) => { coupon: Coupon | null; error: string | null; };
  addReward: (name: string, costInCredits: number, description: string, discountType: DiscountType, discountValue: number) => void;
  updateReward: (reward: Reward) => void;
  deleteReward: (rewardId: string) => Promise<{ success: boolean }>;
  createUser: (name: string, email: string, role: Role.Student | Role.Teacher, initialCredits: number, details: { department?: string; semester?: number; usn?: string; }) => { success: boolean, error: string | null };
  updateUser: (userId: string, updates: { name?: string; email?: string; department?: string; semester?: number; usn?: string; }) => { success: boolean, error: string | null };
  deleteUser: (userId: string) => Promise<{ success: boolean }>;
  validateCouponForPayment: (studentId: string, couponCode: string, amount: number) => { discount: number, error: string | null };
  processPayment: (studentId: string, amount: number, upiId: string, couponCode?: string) => PaymentResult;
}

export const AppContext = createContext<AppContextType | null>(null);

interface AppProviderProps {
  children: ReactNode;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [loggedInUser, setLoggedInUser] = useState<AnyUser | null>(() => getStoredItem('loggedInUser', null));
  const [students, setStudents] = useState<Student[]>(() => getStoredItem('students', STUDENTS));
  const [teachers, setTeachers] = useState<Teacher[]>(() => getStoredItem('teachers', TEACHERS));
  const [rewards, setRewards] = useState<Reward[]>(() => getStoredItem('rewards', REWARDS));
  const [credits, setCredits] = useState<Credit[]>(() => getStoredItem('credits', CREDITS));
  const [redemptions, setRedemptions] = useState<Redemption[]>(() => getStoredItem('redemptions', REDEMPTIONS));
  const [coupons, setCoupons] = useState<Coupon[]>(() => getStoredItem('coupons', COUPONS));
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  
  // Effects to persist state changes to localStorage
  useEffect(() => { localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser)); }, [loggedInUser]);
  useEffect(() => { localStorage.setItem('students', JSON.stringify(students)); }, [students]);
  useEffect(() => { localStorage.setItem('teachers', JSON.stringify(teachers)); }, [teachers]);
  useEffect(() => { localStorage.setItem('rewards', JSON.stringify(rewards)); }, [rewards]);
  useEffect(() => { localStorage.setItem('credits', JSON.stringify(credits)); }, [credits]);
  useEffect(() => { localStorage.setItem('redemptions', JSON.stringify(redemptions)); }, [redemptions]);
  useEffect(() => { localStorage.setItem('coupons', JSON.stringify(coupons)); }, [coupons]);


  const openPaymentModal = () => setIsPaymentModalOpen(true);
  const closePaymentModal = () => setIsPaymentModalOpen(false);

  const login = useCallback((email: string, password: string): string | null => {
    const allUsers: AnyUser[] = [...ADMINS, ...teachers, ...students];
    const user = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user && user.password === password) {
      setLoggedInUser(user);
      return null;
    }
    return 'Invalid credentials. Please try again.';
  }, [students, teachers]);

  const logout = useCallback(() => {
    setLoggedInUser(null);
  }, []);

  const addCredit = useCallback((teacherId: string, studentId: string, points: number, reason: string, documentName?: string, documentType?: string, documentContent?: string) => {
    const newCredit: Credit = {
      id: `c${Date.now()}`,
      teacherId,
      studentId,
      points,
      reason,
      date: new Date().toISOString(),
      documentName,
      documentType,
      documentContent,
    };
    setCredits(prev => [newCredit, ...prev]);
    setStudents(prev => 
      prev.map(s => s.id === studentId ? { ...s, totalCredits: s.totalCredits + points } : s)
    );
  }, []);

  const redeemReward = useCallback((studentId: string, rewardId: string): { coupon: Coupon | null; error: string | null; } => {
    const student = students.find(s => s.id === studentId);
    const reward = rewards.find(r => r.id === rewardId);

    if (!student || !reward) {
      return { coupon: null, error: "An error occurred. Student or reward not found."};
    }

    if (student.totalCredits < reward.costInCredits) {
      return { coupon: null, error: "You do not have enough credits to redeem this reward."};
    }
    
    let code = '';
    let isUnique = false;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    while(!isUnique) {
        code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        if (!coupons.find(c => c.code === code)) {
            isUnique = true;
        }
    }

    const newCoupon: Coupon = {
        id: `coupon${Date.now()}`,
        code,
        studentId,
        rewardId,
        date: new Date().toISOString(),
        status: CouponStatus.UNREDEEMED,
    };

    const newRedemption: Redemption = {
      id: `r${Date.now()}`,
      studentId,
      rewardId,
      date: new Date().toISOString(),
      couponId: newCoupon.id,
    };

    setCoupons(prev => [newCoupon, ...prev]);
    setRedemptions(prev => [newRedemption, ...prev]);
    setStudents(prev => 
      prev.map(s => s.id === studentId ? { ...s, totalCredits: s.totalCredits - reward.costInCredits } : s)
    );
    
    if(loggedInUser?.id === studentId) {
        setLoggedInUser(prev => prev ? {...prev, totalCredits: (prev as Student).totalCredits - reward.costInCredits} as Student : null);
    }
    
    return { coupon: newCoupon, error: null };
  }, [students, rewards, loggedInUser, coupons]);
  
  const addReward = (name: string, costInCredits: number, description: string, discountType: DiscountType, discountValue: number) => {
    const newReward: Reward = { id: `reward${Date.now()}`, name, costInCredits, description, discountType, discountValue };
    setRewards(prev => [...prev, newReward]);
  };
  
  const updateReward = (updatedReward: Reward) => {
    setRewards(prev => prev.map(r => r.id === updatedReward.id ? updatedReward : r));
  };
  
  const deleteReward = async (rewardId: string) => {
    // Simulate an async API call
    await new Promise(resolve => setTimeout(resolve, 500));
    setRewards(prev => prev.filter(r => r.id !== rewardId));
    // In a real app, you would handle API errors here.
    return { success: true };
  };
  
  const createUser = useCallback((name: string, email: string, role: Role.Student | Role.Teacher, initialCredits: number = 0, details: { department?: string; semester?: number; usn?: string; }): { success: boolean, error: string | null } => {
    if (!EMAIL_REGEX.test(email)) {
        return { success: false, error: 'Invalid email format.' };
    }
    const allUsers: AnyUser[] = [...ADMINS, ...teachers, ...students];
    if (allUsers.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        return { success: false, error: 'Email address is already in use.' };
    }

    const { department, semester, usn } = details;

    if (role === Role.Student && (!department || !semester || !usn)) {
        return { success: false, error: 'Department, Semester, and USN are required for students.' };
    }
    if (role === Role.Teacher && !department) {
        return { success: false, error: 'Department is required for teachers.' };
    }
    
    const finalName = role === Role.Teacher && !name.toLowerCase().startsWith('prof.')
        ? `Prof. ${name}`
        : name;

    const newUser = {
        id: `${role}${Date.now()}`,
        name: finalName,
        email,
        password: 'password', // Default password for new users
        role,
    };

    if (role === Role.Student) {
        const newStudent: Student = { ...newUser, role: Role.Student, totalCredits: initialCredits, department, semester, usn };
        setStudents(prev => [...prev, newStudent]);
    } else {
        const newTeacher: Teacher = { ...newUser, role: Role.Teacher, department };
        setTeachers(prev => [...prev, newTeacher]);
    }
    
    return { success: true, error: null };
  }, [students, teachers]);
  
  const updateUser = useCallback((userId: string, updates: { name?: string; email?: string; department?: string; semester?: number; usn?: string; }): { success: boolean, error: string | null } => {
      const allUsers: AnyUser[] = [...ADMINS, ...teachers, ...students];
      if (updates.email) {
          if (!EMAIL_REGEX.test(updates.email)) {
              return { success: false, error: 'Invalid email format.' };
          }
          if (allUsers.some(u => u.email.toLowerCase() === updates.email!.toLowerCase() && u.id !== userId)) {
              return { success: false, error: 'Email address is already in use.' };
          }
      }

      let userFound = false;
      setStudents(prev => prev.map(s => {
          if (s.id === userId) {
              userFound = true;
              return { ...s, ...updates };
          }
          return s;
      }));

      if (!userFound) {
          setTeachers(prev => prev.map(t => {
              if (t.id === userId) {
                  userFound = true;
                  // Exclude student-only fields for teachers
                  const { semester, usn, ...teacherUpdates } = updates;
                   if (teacherUpdates.name && !teacherUpdates.name.toLowerCase().startsWith('prof.')) {
                      teacherUpdates.name = `Prof. ${teacherUpdates.name}`;
                  }
                  return { ...t, ...teacherUpdates };
              }
              return t;
          }));
      }

      if (!userFound) {
        return { success: false, error: "User not found." };
      }
      
      return { success: true, error: null };
  }, [students, teachers]);

  const deleteUser = async (userId: string) => {
    // Simulate an async API call
    await new Promise(resolve => setTimeout(resolve, 500));

    // Check if the user is a student to perform targeted state updates
    if (students.some(s => s.id === userId)) {
        setStudents(prev => prev.filter(s => s.id !== userId));
        setCredits(prev => prev.filter(c => c.studentId !== userId));
        setRedemptions(prev => prev.filter(r => r.studentId !== userId));
        setCoupons(prev => prev.filter(c => c.studentId !== userId));
    } 
    // If not a student, check if they are a teacher
    else if (teachers.some(t => t.id === userId)) {
        setTeachers(prev => prev.filter(t => t.id !== userId));
        setCredits(prev => prev.filter(c => c.teacherId !== userId));
    }
    
    // In a real app, you would handle API errors here.
    return { success: true };
  };

  const validateCouponForPayment = useCallback((studentId: string, couponCode: string, amount: number): { discount: number, error: string | null } => {
    if (!couponCode) return { discount: 0, error: 'Please enter a coupon code.' };
    if (!amount || amount <= 0) return { discount: 0, error: 'Please enter a valid amount before applying a coupon.' };
    
    const coupon = coupons.find(c => c.code.toLowerCase() === couponCode.toLowerCase());
    
    if (!coupon) return { discount: 0, error: 'Invalid coupon code.' };
    if (coupon.studentId !== studentId) return { discount: 0, error: 'This coupon does not belong to you.' };
    if (coupon.status === CouponStatus.REDEEMED) return { discount: 0, error: 'This coupon has already been used.' };

    const reward = rewards.find(r => r.id === coupon.rewardId);
    if (!reward) return { discount: 0, error: 'Associated reward not found for this coupon.' };
    
    let calculatedDiscount = 0;
    if (reward.discountType === DiscountType.PERCENTAGE) {
        calculatedDiscount = (amount * reward.discountValue) / 100;
    } else { // FIXED
        calculatedDiscount = reward.discountValue;
    }

    const finalDiscount = Math.min(calculatedDiscount, amount);

    return { discount: finalDiscount, error: null };
  }, [coupons, rewards]);

  const processPayment = useCallback((studentId: string, amount: number, upiId: string, couponCode?: string): PaymentResult => {
    if (!amount || amount <= 0) return { success: false, error: 'Invalid payment amount.', finalAmount: amount, discountApplied: 0, utr: null };
    if (!upiId) return { success: false, error: 'UPI ID is required.', finalAmount: amount, discountApplied: 0, utr: null };

    let discount = 0;
    let finalAmount = amount;
    let utr: string | null = null;
    
    if (couponCode) {
        const validation = validateCouponForPayment(studentId, couponCode, amount);
        if (validation.error) {
            return { success: false, error: validation.error, finalAmount: amount, discountApplied: 0, utr: null };
        }
        discount = validation.discount;

        if (discount > 0) {
            const usedCoupon = coupons.find(c => c.code.toLowerCase() === couponCode.toLowerCase() && c.status === CouponStatus.UNREDEEMED);
            if (usedCoupon) {
                utr = `UTR${Date.now()}`;
                setCoupons(prev => 
                    prev.map(c => 
                        c.id === usedCoupon.id
                        ? { ...c, status: CouponStatus.REDEEMED }
                        : c
                    )
                );
                setRedemptions(prev =>
                    prev.map(r =>
                        r.couponId === usedCoupon.id
                        ? { ...r, utr }
                        : r
                    )
                );
            }
        }
    }

    finalAmount = Math.max(0, amount - discount);

    // Simulate payment...
    // In a real app, you would integrate with a payment gateway here.
    
    return { success: true, error: null, finalAmount, discountApplied: discount, utr };
  }, [validateCouponForPayment, coupons, setCoupons, setRedemptions]);


  const value = {
    loggedInUser,
    students,
    teachers,
    rewards,
    credits,
    redemptions,
    coupons,
    isPaymentModalOpen,
    openPaymentModal,
    closePaymentModal,
    login,
    logout,
    addCredit,
    redeemReward,
    addReward,
    updateReward,
    deleteReward,
    createUser,
    updateUser,
    deleteUser,
    validateCouponForPayment,
    processPayment,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};