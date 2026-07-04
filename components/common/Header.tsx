
import React, { useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { CreditCardIcon } from './Icons';
import { Role } from '../../types';

const Header: React.FC = () => {
  const context = useContext(AppContext);
  if (!context) return null;
  const { loggedInUser, logout, openPaymentModal } = context;

  const displayName = loggedInUser && loggedInUser.role === Role.Teacher && !loggedInUser.name.toLowerCase().startsWith('prof.')
    ? `Prof. ${loggedInUser.name}`
    : loggedInUser?.name;

  return (
    <header className="bg-brand-primary shadow-md">
      <div className="container mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <CreditCardIcon className="h-8 w-8 text-white" />
          <h1 className="text-xl md:text-2xl font-bold text-white">Campus Credit System</h1>
        </div>
        {loggedInUser && (
          <div className="flex items-center space-x-2 sm:space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-white font-semibold">{displayName}</p>
              <p className="text-indigo-200 text-sm capitalize">{loggedInUser.role}</p>
            </div>
            {loggedInUser.role === Role.Student && (
              <button
                onClick={openPaymentModal}
                className="bg-brand-accent text-white font-semibold py-2 px-4 rounded-lg hover:bg-emerald-600 transition duration-300"
              >
                Payment
              </button>
            )}
            <button
              onClick={logout}
              className="bg-white text-brand-primary font-semibold py-2 px-4 rounded-lg hover:bg-indigo-100 transition duration-300"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
