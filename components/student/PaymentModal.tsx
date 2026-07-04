import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../../context/AppContext';
import { PaymentResult, Student } from '../../types';
import { CheckCircleIcon, XCircleIcon } from '../common/Icons';

const studentInputClasses = "mt-1 block w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3.5 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/40 focus:bg-indigo-50 sm:text-sm";
const couponInputClasses = "flex-1 min-w-0 block w-full bg-white text-slate-900 border border-slate-300 rounded-none rounded-l-lg px-3.5 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:z-10 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/40 focus:bg-indigo-50 sm:text-sm";

const PaymentModal: React.FC = () => {
    const context = useContext(AppContext);
    const [upiId, setUpiId] = useState('');
    const [amount, setAmount] = useState('');
    const [couponCode, setCouponCode] = useState('');
    
    const [discount, setDiscount] = useState(0);
    const [finalAmount, setFinalAmount] = useState(0);
    const [couponFeedback, setCouponFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);

    const student = context?.loggedInUser as Student;

    useEffect(() => {
        const numericAmount = parseFloat(amount) || 0;
        setFinalAmount(Math.max(0, numericAmount - discount));
    }, [amount, discount]);

    const handleApplyCoupon = () => {
        if (!context || !student) return;
        setCouponFeedback(null);
        setDiscount(0);

        const numericAmount = parseFloat(amount);
        if (!numericAmount || numericAmount <= 0) {
            setCouponFeedback({type: 'error', message: 'Please enter an amount first.'});
            return;
        }
        
        if (!couponCode) {
            setCouponFeedback({type: 'error', message: 'Please enter a coupon code.'});
            return;
        }

        const { discount: newDiscount, error } = context.validateCouponForPayment(student.id, couponCode, numericAmount);

        if (error) {
            setCouponFeedback({type: 'error', message: error});
        } else {
            setDiscount(newDiscount);
            setCouponFeedback({type: 'success', message: `Discount of ${newDiscount.toFixed(2)} applied!`});
        }
    };

    const handlePayment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!context || !student) return;
        setPaymentResult(null);

        const numericAmount = parseFloat(amount);
        const result = context.processPayment(student.id, numericAmount, upiId, couponCode);
        setPaymentResult(result);

        if (result.success) {
            // Reset form after successful payment, maybe close modal after a delay
            setTimeout(() => {
                context.closePaymentModal();
            }, 3000);
        }
    };
    
    if (!context) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md relative">
                <button onClick={context.closePaymentModal} className="absolute top-3 right-3 text-slate-400 hover:text-slate-600">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-semibold mb-4 text-brand-dark">Make a Payment</h3>

                {paymentResult?.success ? (
                    <div className="text-center py-8">
                        <CheckCircleIcon className="h-16 w-16 text-emerald-500 mx-auto"/>
                        <h4 className="text-xl font-bold mt-4 text-brand-dark">Payment Successful!</h4>
                        <p className="text-slate-600 mt-2">
                            Paid <span className="font-semibold">{paymentResult.finalAmount.toFixed(2)}</span>.
                            {paymentResult.discountApplied > 0 && ` You saved ${paymentResult.discountApplied.toFixed(2)}!`}
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handlePayment} className="space-y-4">
                        <div>
                            <label htmlFor="upiId" className="block text-sm font-medium text-slate-700">UPI ID</label>
                            <input type="text" id="upiId" value={upiId} onChange={e => setUpiId(e.target.value)} required placeholder="yourname@bank" className={studentInputClasses}/>
                        </div>
                        <div>
                            <label htmlFor="amount" className="block text-sm font-medium text-slate-700">Amount to Pay</label>
                            <input type="number" id="amount" value={amount} onChange={e => setAmount(e.target.value)} required min="0.01" step="0.01" placeholder="0.00" className={studentInputClasses}/>
                        </div>
                        <div>
                            <label htmlFor="couponCode" className="block text-sm font-medium text-slate-700">Coupon Code (Optional)</label>
                            <div className="mt-1 flex rounded-lg shadow-sm">
                                <input type="text" id="couponCode" value={couponCode} onChange={e => {setCouponCode(e.target.value); setCouponFeedback(null); setDiscount(0);}} placeholder="e.g. A7B9C4" className={couponInputClasses}/>
                                <button type="button" onClick={handleApplyCoupon} className="inline-flex items-center px-3 rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 text-slate-600 text-sm hover:bg-slate-100 font-medium focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary">
                                    Apply
                                </button>
                            </div>
                            {couponFeedback && (
                                <p className={`mt-2 text-sm flex items-center gap-1.5 ${couponFeedback.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {couponFeedback.type === 'success' ? <CheckCircleIcon className="h-4 w-4"/> : <XCircleIcon className="h-4 w-4"/> }
                                    {couponFeedback.message}
                                </p>
                            )}
                        </div>

                        <div className="pt-4 border-t border-slate-200">
                            <div className="flex justify-between items-center text-sm text-slate-600">
                                <span>Subtotal</span>
                                <span>{(parseFloat(amount) || 0).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm text-emerald-600 font-semibold">
                                <span>Discount</span>
                                <span>- {discount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-lg font-bold text-brand-dark mt-2">
                                <span>Final Amount</span>
                                <span>{finalAmount.toFixed(2)}</span>
                            </div>
                        </div>

                        {paymentResult && !paymentResult.success && (
                            <p className="text-sm text-red-600 flex items-center gap-1.5">
                                <XCircleIcon className="h-4 w-4"/>
                                {paymentResult.error}
                            </p>
                        )}

                        <div className="flex justify-end gap-4 pt-4">
                            <button type="button" onClick={context.closePaymentModal} className="bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-200 transition">Cancel</button>
                            <button type="submit" className="bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-brand-secondary transition">
                                Pay Now
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default PaymentModal;