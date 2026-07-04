import React, { useState, useContext, FC, FormEvent } from 'react';
import { AppContext } from '../../context/AppContext';
import { Role } from '../../types';
import { AcademicCapIcon, PresentationChartBarIcon, CogIcon } from '../common/Icons';

interface LoginCardProps {
  role: Role;
  title: string;
  icon: React.ReactNode;
  defaultEmail: string;
  buttonColor: string;
  buttonHoverColor: string;
  focusClasses: string;
}

const LoginCard: FC<LoginCardProps> = ({ role, title, icon, defaultEmail, buttonColor, buttonHoverColor, focusClasses }) => {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const context = useContext(AppContext);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!context) return;
    const loginError = context.login(email, password);
    if (loginError) {
      setError(loginError);
    } else {
      setError(null);
    }
  };

  const inputBaseClasses = "block w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3.5 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none sm:text-sm";

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 transform hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4">{icon}</div>
        <h3 className="text-xl font-bold text-brand-dark">{title}</h3>
        <p className="text-sm text-slate-500 mb-6">Sign in to continue</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor={`email-${role}`} className="sr-only">Email address</label>
          <input
            id={`email-${role}`}
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${inputBaseClasses} ${focusClasses}`}
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor={`password-${role}`} className="sr-only">Password</label>
          <input
            id={`password-${role}`}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={`${inputBaseClasses} ${focusClasses}`}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="text-xs text-red-600 text-center">{error}</p>}
        <button
          type="submit"
          className={`w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white ${buttonColor} ${buttonHoverColor} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-primary transition duration-300`}
        >
          Login as {title}
        </button>
      </form>
    </div>
  );
};


const Login: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-login-gradient p-4 font-sans">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-brand-dark tracking-tight sm:text-5xl">
            Campus Credit System
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Please select your role to sign in.
          </p>
           <p className="mt-2 text-sm text-slate-500">
            (For demo purposes, the password for all accounts is: <code className="font-mono bg-slate-200 p-1 rounded">password</code>)
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <LoginCard
            role={Role.Student}
            title="Student"
            icon={<AcademicCapIcon className="h-12 w-12 text-brand-primary" />}
            defaultEmail="student@campus.edu"
            buttonColor="bg-brand-primary"
            buttonHoverColor="hover:bg-brand-secondary"
            focusClasses="focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/40 focus:bg-indigo-50"
          />
          <LoginCard
            role={Role.Teacher}
            title="Teacher"
            icon={<PresentationChartBarIcon className="h-12 w-12 text-emerald-600" />}
            defaultEmail="teacher@campus.edu"
            buttonColor="bg-emerald-600"
            buttonHoverColor="hover:bg-emerald-700"
            focusClasses="focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/40 focus:bg-emerald-50"
          />
           <LoginCard
            role={Role.Admin}
            title="Admin"
            icon={<CogIcon className="h-12 w-12 text-gray-600" />}
            defaultEmail="admin@campus.edu"
            buttonColor="bg-gray-700"
            buttonHoverColor="hover:bg-gray-800"
            focusClasses="focus:border-gray-700 focus:ring-2 focus:ring-gray-700/40 focus:bg-gray-50"
          />
        </div>
      </div>
    </div>
  );
};

export default Login;