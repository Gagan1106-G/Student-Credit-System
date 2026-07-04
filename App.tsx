
import React, { useContext } from 'react';
import { AppContext } from './context/AppContext';
import { Role } from './types';
import Login from './components/auth/Login';
import AdminDashboard from './components/admin/AdminDashboard';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import Header from './components/common/Header';
import PaymentModal from './components/student/PaymentModal';

const App: React.FC = () => {
  const context = useContext(AppContext);

  if (!context) {
    return <div>Loading...</div>;
  }
  
  const { loggedInUser, isPaymentModalOpen } = context;

  const renderDashboard = () => {
    if (!loggedInUser) {
      return <Login />;
    }

    switch (loggedInUser.role) {
      case Role.Admin:
        return <AdminDashboard />;
      case Role.Teacher:
        return <TeacherDashboard />;
      case Role.Student:
        return <StudentDashboard />;
      default:
        return <Login />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {loggedInUser && <Header />}
      <main className={loggedInUser ? "container mx-auto p-4 md:p-8" : ""}>
        {renderDashboard()}
      </main>
      {isPaymentModalOpen && loggedInUser?.role === Role.Student && <PaymentModal />}
    </div>
  );
};

export default App;