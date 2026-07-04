import React, { useState, useContext, useEffect, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { Reward, Student, Teacher, Role, AnyUser, DiscountType } from '../../types';
import { GiftIcon, UserGroupIcon, PlusCircleIcon, PencilIcon, TrashIcon, SparklesIcon, PaperClipIcon, XCircleIcon, MicrophoneIcon } from '../common/Icons';
import { GoogleGenAI, Type } from "@google/genai";

declare var XLSX: any;

type Tab = 'users' | 'rewards';
type ModalMode = 'create' | 'edit';

const adminInputClasses = "mt-1 block w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3.5 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:border-gray-700 focus:ring-2 focus:ring-gray-700/40 focus:bg-gray-50 sm:text-sm";
const adminSelectClasses = "mt-1 block w-full bg-white text-slate-900 border border-slate-300 rounded-lg pl-3.5 pr-10 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:border-gray-700 focus:ring-2 focus:ring-gray-700/40 focus:bg-gray-50 sm:text-sm";


// Helper functions for file reading
const fileToDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const readTextFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsText(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const readExcelFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsArrayBuffer(file);
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target!.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                // Convert sheet to a CSV string for the AI to easily parse
                const csvData = XLSX.utils.sheet_to_csv(worksheet);
                resolve(csvData);
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = error => reject(error);
    });
};


const UserFormModal: React.FC<{
    isOpen: boolean;
    mode: ModalMode;
    userToEdit?: AnyUser | null;
    onClose: () => void;
    onSubmit: (data: any) => { success: boolean; error: string | null };
}> = ({ isOpen, mode, userToEdit, onClose, onSubmit }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role.Student | Role.Teacher>(Role.Student);
    const [department, setDepartment] = useState('');
    const [semester, setSemester] = useState('');
    const [usn, setUsn] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (mode === 'edit' && userToEdit) {
            setName(userToEdit.name);
            setEmail(userToEdit.email);
            if (userToEdit.role === Role.Student || userToEdit.role === Role.Teacher) {
                setRole(userToEdit.role);
            }
            if (userToEdit.role === Role.Student) {
                const student = userToEdit as Student;
                setDepartment(student.department || '');
                setSemester(student.semester?.toString() || '');
                setUsn(student.usn || '');
            } else if (userToEdit.role === Role.Teacher) {
                const teacher = userToEdit as Teacher;
                setDepartment(teacher.department || '');
                setSemester('');
                setUsn('');
            } else {
                setDepartment('');
                setSemester('');
                setUsn('');
            }
        } else {
            setName('');
            setEmail('');
            setRole(Role.Student);
            setDepartment('');
            setSemester('');
            setUsn('');
        }
        setError(null);
    }, [mode, userToEdit, isOpen]);

    useEffect(() => {
        // Clear student-only fields if role is changed to Teacher
        if (role === Role.Teacher) {
            setSemester('');
            setUsn('');
        }
    }, [role]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        const data: any = {
            ...(mode === 'edit' && { id: userToEdit?.id }),
            name,
            email,
            role,
            department
        };
        if (role === Role.Student) {
            data.semester = semester;
            data.usn = usn;
        }
        const result = onSubmit(data);
        if (result.success) {
            onClose();
        } else {
            setError(result.error);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                <h3 className="text-xl font-semibold mb-4 text-brand-dark">
                    {mode === 'create' ? 'Create New User' : `Edit ${userToEdit?.name}`}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-slate-700">Full Name</label>
                        <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} required className={adminInputClasses}/>
                    </div>
                     <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email Address</label>
                        <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} required className={adminInputClasses}/>
                    </div>
                     <div>
                        <label htmlFor="role" className="block text-sm font-medium text-slate-700">Role</label>
                        <select id="role" value={role} onChange={e => setRole(e.target.value as Role.Student | Role.Teacher)} disabled={mode === 'edit'} className={`${adminSelectClasses} disabled:bg-slate-100`}>
                            <option value={Role.Student}>Student</option>
                            <option value={Role.Teacher}>Teacher</option>
                        </select>
                    </div>

                    {(role === Role.Student || role === Role.Teacher) && (
                         <div>
                            <label htmlFor="department" className="block text-sm font-medium text-slate-700">Department</label>
                            <input type="text" id="department" value={department} onChange={e => setDepartment(e.target.value)} required className={adminInputClasses}/>
                        </div>
                    )}
                    
                    {role === Role.Student && (
                        <>
                            <div>
                                <label htmlFor="semester" className="block text-sm font-medium text-slate-700">Semester</label>
                                <input type="number" id="semester" value={semester} onChange={e => setSemester(e.target.value)} required min="1" max="12" className={adminInputClasses}/>
                            </div>
                             <div>
                                <label htmlFor="usn" className="block text-sm font-medium text-slate-700">USN</label>
                                <input type="text" id="usn" value={usn} onChange={e => setUsn(e.target.value)} required className={adminInputClasses}/>
                            </div>
                        </>
                    )}

                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-200 transition">Cancel</button>
                        <button type="submit" className="bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-brand-secondary transition">
                            {mode === 'create' ? 'Create User' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const RewardFormModal: React.FC<{
    isOpen: boolean;
    mode: ModalMode;
    rewardToEdit?: Reward | null;
    onClose: () => void;
    onSubmit: (data: any) => { success: boolean; error: string | null };
}> = ({ isOpen, mode, rewardToEdit, onClose, onSubmit }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [cost, setCost] = useState('');
    const [discountType, setDiscountType] = useState<DiscountType>(DiscountType.FIXED);
    const [discountValue, setDiscountValue] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // If there's initial data (from edit or AI extraction), populate the form
        if (rewardToEdit) {
            setName(rewardToEdit.name || '');
            setDescription(rewardToEdit.description || '');
            setCost(rewardToEdit.costInCredits?.toString() || '');
            setDiscountType(rewardToEdit.discountType || DiscountType.FIXED);
            setDiscountValue(rewardToEdit.discountValue?.toString() || '');
        } else { // This is for a blank 'create' form
            setName('');
            setDescription('');
            setCost('');
            setDiscountType(DiscountType.FIXED);
            setDiscountValue('');
        }
        setError(null);
    }, [rewardToEdit, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        const result = onSubmit({
            ...(mode === 'edit' && { id: rewardToEdit?.id }),
            name,
            description,
            costInCredits: cost,
            discountType,
            discountValue,
        });
        if (result.success) {
            onClose();
        } else {
            setError(result.error);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                <h3 className="text-xl font-semibold mb-4 text-brand-dark">
                    {mode === 'create' ? 'Create New Reward' : `Edit ${rewardToEdit?.name}`}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="reward-name" className="block text-sm font-medium text-slate-700">Reward Name</label>
                        <input type="text" id="reward-name" value={name} onChange={e => setName(e.target.value)} required className={adminInputClasses}/>
                    </div>
                    <div>
                        <label htmlFor="reward-cost" className="block text-sm font-medium text-slate-700">Cost in Credits</label>
                        <input type="number" id="reward-cost" value={cost} onChange={e => setCost(e.target.value)} required min="1" className={adminInputClasses}/>
                    </div>
                     <div>
                        <label htmlFor="reward-description" className="block text-sm font-medium text-slate-700">Description</label>
                        <textarea id="reward-description" value={description} onChange={e => setDescription(e.target.value)} required rows={3} className={adminInputClasses}></textarea>
                    </div>
                    <div>
                        <label htmlFor="reward-discount-type" className="block text-sm font-medium text-slate-700">Discount Type</label>
                        <select id="reward-discount-type" value={discountType} onChange={e => setDiscountType(e.target.value as DiscountType)} className={adminSelectClasses}>
                            <option value={DiscountType.FIXED}>Fixed Amount</option>
                            <option value={DiscountType.PERCENTAGE}>Percentage</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="reward-discount-value" className="block text-sm font-medium text-slate-700">
                            {discountType === DiscountType.PERCENTAGE ? 'Discount Percentage (%)' : 'Discount Amount'}
                        </label>
                        <input type="number" id="reward-discount-value" value={discountValue} onChange={e => setDiscountValue(e.target.value)} required min="0" className={adminInputClasses}/>
                    </div>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="bg-slate-100 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-200 transition">Cancel</button>
                        <button type="submit" className="bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-brand-secondary transition">
                            {mode === 'create' ? 'Create Reward' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const SelectedFileChip: React.FC<{ file: File; onRemove: () => void; }> = ({ file, onRemove }) => (
    <div className="mt-2 flex items-center justify-between bg-slate-100 p-2 rounded-lg text-sm">
        <div className="flex items-center gap-2 text-slate-700 min-w-0">
            <PaperClipIcon className="h-4 w-4 flex-shrink-0" />
            <span className="font-medium truncate">{file.name}</span>
        </div>
        <button type="button" onClick={onRemove} className="text-slate-500 hover:text-red-600 ml-2">
            <XCircleIcon className="h-5 w-5" />
        </button>
    </div>
);


const AdminDashboard: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('users');
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [userModalMode, setUserModalMode] = useState<ModalMode>('create');
    const [editingUser, setEditingUser] = useState<AnyUser | null>(null);

    const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
    const [rewardModalMode, setRewardModalMode] = useState<ModalMode>('create');
    const [editingReward, setEditingReward] = useState<Reward | null>(null);
    
    // AI Command Center State
    const [aiCommand, setAiCommand] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [aiFeedback, setAiFeedback] = useState<{ type: 'success' | 'error' | 'warning', message: string } | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isListening, setIsListening] = useState(false);
    const [isSpeechSupported, setIsSpeechSupported] = useState(false);
    const recognitionRef = useRef<any>(null);

    // Manual Deletion Loading State
    const [deletingId, setDeletingId] = useState<string | null>(null);

    // AI Reward Creation State
    const [isProcessingRewardFile, setIsProcessingRewardFile] = useState(false);
    const rewardFileInputRef = useRef<HTMLInputElement>(null);

    const context = useContext(AppContext);
    
    useEffect(() => {
        const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognitionAPI) {
            setIsSpeechSupported(true);
            const recognition = new SpeechRecognitionAPI();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            recognition.onstart = () => setIsListening(true);
            recognition.onend = () => setIsListening(false);
            recognition.onerror = (event: any) => {
                console.error("Speech recognition error", event.error);
                setIsListening(false);
            };
            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setAiCommand(prev => (prev ? prev + ' ' : '') + transcript);
            };
            recognitionRef.current = recognition;
        } else {
            setIsSpeechSupported(false);
        }
    }, []);

    if (!context) return <p>Loading context...</p>;

    const { students, teachers, rewards, addReward, updateReward, deleteReward, createUser, updateUser, deleteUser } = context;
    
    // AI Command Center handlers
    const handleFileSelect = () => fileInputRef.current?.click();
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setSelectedFile(e.target.files[0]);
        }
    };
    const handleRemoveFile = () => setSelectedFile(null);
    const handleToggleListening = () => {
        if (!recognitionRef.current) return;
        if (isListening) {
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.start();
        }
    };


    const handleProcessAiCommand = async () => {
        if (!aiCommand.trim() && !selectedFile) {
            setAiFeedback({ type: 'error', message: 'Please enter a command or upload a file.' });
            return;
        }

        setIsProcessing(true);
        setAiFeedback(null);
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        try {
            const isDeleteCommand = /delete|remove|erase/i.test(aiCommand);

            if (isDeleteCommand) {
                // --- DELETION LOGIC ---
                const systemInstruction = `You are an intelligent deletion engine for a campus system. Your task is to interpret an admin's command and identify entities to delete.
- The user's command will specify what to delete (e.g., 'student', 'teacher', 'reward').
- The identifier can be a name or an email address for users, and a name for rewards.
- Your output MUST be a JSON object with two optional arrays: 'users' and 'rewards'. Each object in these arrays must contain a single 'identifier' key.
- For example: {"users": [{"identifier": "student2@campus.edu"}, {"identifier": "Prof. Davis"}], "rewards": [{"identifier": "Free Xerox (25 units)"}]}`;

                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: `Admin Command: "${aiCommand}". Please process this command and generate the corresponding JSON object for deletion.`,
                    config: {
                        systemInstruction,
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                users: {
                                    type: Type.ARRAY,
                                    description: "A list of users to delete, identified by name or email.",
                                    items: { type: Type.OBJECT, properties: { identifier: { type: Type.STRING } } }
                                },
                                rewards: {
                                    type: Type.ARRAY,
                                    description: "A list of rewards to delete, identified by name.",
                                    items: { type: Type.OBJECT, properties: { identifier: { type: Type.STRING } } }
                                }
                            }
                        }
                    }
                });
                
                const results = JSON.parse(response.text.trim());
                const deletedItems: string[] = [];
                const notFoundItems: string[] = [];

                if (results.users && Array.isArray(results.users)) {
                    for (const userToDelete of results.users) {
                        const identifier = userToDelete.identifier.toLowerCase();
                        const user = [...students, ...teachers].find(u => u.name.toLowerCase() === identifier || u.email.toLowerCase() === identifier);
                        if (user) {
                            await deleteUser(user.id);
                            deletedItems.push(`${user.name} (${user.role})`);
                        } else {
                            notFoundItems.push(userToDelete.identifier);
                        }
                    }
                }

                if (results.rewards && Array.isArray(results.rewards)) {
                    for (const rewardToDelete of results.rewards) {
                        const identifier = rewardToDelete.identifier.toLowerCase();
                        const reward = rewards.find(r => r.name.toLowerCase() === identifier);
                        if (reward) {
                            await deleteReward(reward.id);
                            deletedItems.push(`${reward.name} (reward)`);
                        } else {
                            notFoundItems.push(rewardToDelete.identifier);
                        }
                    }
                }
                
                let finalMessage = '';
                if (deletedItems.length > 0) {
                    finalMessage += `Successfully deleted: ${deletedItems.join(', ')}.`;
                }
                if (notFoundItems.length > 0) {
                    finalMessage += `\nCould not find: ${notFoundItems.join(', ')}.`;
                }

                if (!finalMessage) {
                    throw new Error("The AI could not identify any items to delete from your command.");
                }
                
                setAiFeedback({ 
                    type: notFoundItems.length > 0 && deletedItems.length > 0 ? 'warning' : notFoundItems.length > 0 ? 'error' : 'success', 
                    message: finalMessage.trim() 
                });
                setAiCommand('');
                handleRemoveFile();

            } else if (selectedFile) {
                // --- CREATION LOGIC ---
                let fileContent: string | null = null;
                const fileType = selectedFile.type;

                if (fileType.includes('sheet') || fileType.includes('excel') || selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls') || selectedFile.name.endsWith('.csv')) {
                    fileContent = await readExcelFile(selectedFile);
                } else {
                    fileContent = await readTextFile(selectedFile);
                }

                if (!fileContent) throw new Error("Could not read the content of the uploaded file.");
                
                const systemInstruction = `You are an intelligent user creation engine for a campus system. Your task is to parse the content of a file, provided in CSV format, to create a list of users.
1.  Analyze the header row to identify columns for 'name', 'email', 'department', 'semester', and 'usn'. Headers can have variations (e.g., 'Full Name', 'Email Address', 'Dept').
2.  Determine the user's role: If a row contains data for 'semester' or 'usn', the role is 'student'. If it only has 'department', the role is 'teacher'.
3.  'name' and 'email' are mandatory. Ignore any rows missing these.
4.  Your final output MUST be a JSON array of user objects. Do not include invalid entries. For example: [{"name": "John Doe", "email": "john@example.com", "role": "student", "department": "CS", "semester": 3, "usn": "1CS21CS001"}]`;

                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: `Admin Command: "${aiCommand}"\n\nPlease process the following roster file content (in CSV format) and generate the corresponding JSON array of users.\n\n---\n${fileContent}\n---`,
                    config: {
                        systemInstruction,
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING }, email: { type: Type.STRING }, role: { type: Type.STRING },
                                    department: { type: Type.STRING }, semester: { type: Type.NUMBER }, usn: { type: Type.STRING }
                                },
                                required: ["name", "email", "role"]
                            }
                        }
                    }
                });

                const results = JSON.parse(response.text.trim());
                if (!Array.isArray(results) || results.length === 0) {
                    throw new Error("The AI could not extract any valid users to create from the file.");
                }

                const successMessages: string[] = [];
                const errorMessages: string[] = [];
                results.forEach(user => {
                    const { name, email, role, department, semester, usn } = user;
                    if (role !== Role.Student && role !== Role.Teacher) {
                        errorMessages.push(`Invalid role ('${role}') for ${name}.`);
                        return;
                    }
                    const result = createUser(name, email, role, 0, { department, semester, usn });
                    if (result.success) {
                        successMessages.push(`${name} (${role})`);
                    } else {
                        errorMessages.push(`${name}: ${result.error}`);
                    }
                });

                let finalMessage = '';
                let finalType: 'success' | 'error' | 'warning' = 'success';
                if (successMessages.length > 0) finalMessage = `Successfully created ${successMessages.length} users: ${successMessages.join(', ')}.`;
                if (errorMessages.length > 0) {
                    finalMessage += `\n\n${errorMessages.length} Operations Failed: ${errorMessages.join('; ')}.`;
                    finalType = successMessages.length > 0 ? 'warning' : 'error';
                }
                if (!finalMessage) {
                    finalMessage = "No new users were created. The data might already exist or the file was empty.";
                    finalType = 'warning';
                }

                setAiFeedback({ type: finalType, message: finalMessage.trim() });
                setAiCommand('');
                handleRemoveFile();
            } else {
                 setAiFeedback({ type: 'error', message: 'For creation, upload a file. For deletion, use keywords like "delete" or "remove".' });
            }
        } catch (error) {
            console.error("AI Command Error:", error);
            const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
            setAiFeedback({ type: 'error', message: `Error: ${errorMessage}` });
        } finally {
            setIsProcessing(false);
        }
    };


    // User Modal Handlers
    const handleOpenCreateUserModal = () => {
        setUserModalMode('create');
        setEditingUser(null);
        setIsUserModalOpen(true);
    };

    const handleOpenEditUserModal = (user: AnyUser) => {
        setUserModalMode('edit');
        setEditingUser(user);
        setIsUserModalOpen(true);
    };

    const handleDeleteUser = async (user: AnyUser) => {
        if (window.confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
            setDeletingId(user.id);
            try {
                await deleteUser(user.id);
            } catch (error) {
                console.error("Failed to delete user:", error);
                // Optionally set an error message to display to the user
            } finally {
                setDeletingId(null);
            }
        }
    };
    
    const handleUserFormSubmit = (data: any) => {
        const details: { department?: string; semester?: number; usn?: string; } = {};
        
        if (data.role === Role.Student) {
            details.department = data.department;
            details.semester = data.semester ? parseInt(data.semester, 10) : undefined;
            details.usn = data.usn;
        } else if (data.role === Role.Teacher) {
            details.department = data.department;
        }
    
        if (userModalMode === 'create') {
            return createUser(data.name, data.email, data.role, 0, details);
        } else {
            const updates: { name: string; email: string; department?: string; semester?: number; usn?: string; } = {
                name: data.name,
                email: data.email,
                ...details,
            };
            return updateUser(data.id, updates);
        }
    };

    // Reward Modal Handlers
    const handleOpenCreateRewardModal = () => {
        setRewardModalMode('create');
        setEditingReward(null);
        setIsRewardModalOpen(true);
    };

    const handleOpenEditRewardModal = (reward: Reward) => {
        setRewardModalMode('edit');
        setEditingReward(reward);
        setIsRewardModalOpen(true);
    };

     const handleDeleteReward = async (reward: Reward) => {
        if (window.confirm(`Are you sure you want to delete the reward "${reward.name}"?`)) {
            setDeletingId(reward.id);
            try {
                await deleteReward(reward.id);
            } catch (error) {
                console.error("Failed to delete reward:", error);
            } finally {
                setDeletingId(null);
            }
        }
    };

    const handleRewardFormSubmit = (data: any): { success: boolean; error: string | null } => {
        const cost = parseInt(data.costInCredits, 10);
        const value = parseFloat(data.discountValue);
        
        if (isNaN(cost) || cost <= 0) {
            return { success: false, error: 'Cost must be a positive number.' };
        }
        if (isNaN(value) || value < 0) {
            return { success: false, error: 'Discount value must be a non-negative number.' };
        }
        if (data.discountType === DiscountType.PERCENTAGE && (value > 100)) {
            return { success: false, error: 'Percentage discount cannot exceed 100.' };
        }
        
        if (rewardModalMode === 'create') {
            addReward(data.name, cost, data.description, data.discountType, value);
        } else {
            updateReward({ id: data.id, name: data.name, costInCredits: cost, description: data.description, discountType: data.discountType, discountValue: value });
        }
        return { success: true, error: null };
    };

    // AI Reward Creation Handlers
    const handleFileSelectForReward = () => rewardFileInputRef.current?.click();

    const handleCreateRewardFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) {
            return;
        }
        const file = e.target.files[0];
        setIsProcessingRewardFile(true);
        setAiFeedback(null);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            const systemInstruction = `You are an intelligent data extractor for a Campus Credit System. Your task is to analyze the provided file content and extract information to create a new reward.
Identify the following fields:
- name: The name of the reward.
- costInCredits: The price of the reward in credits.
- description: A short description of the reward.
- discountType: The type of discount. It must be either 'PERCENTAGE' or 'FIXED'.
- discountValue: The numeric value of the discount.

Return a single JSON object with these fields. If a field cannot be determined, use a sensible default (e.g., 0 for numbers, empty string for strings). The 'name' and 'costInCredits' are the most important fields.`;

            const userPrompt = "Extract the reward information from the following file content.";
            
            const requestParts: any[] = [{ text: userPrompt }];

            if (file.type.startsWith('image/')) {
                const dataUrl = await fileToDataURL(file);
                const base64Data = dataUrl.split(',')[1];
                requestParts.push({ inlineData: { mimeType: file.type, data: base64Data } });
            } else {
                let fileContent: string;
                if (file.type.includes('sheet') || file.type.includes('excel') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
                    fileContent = await readExcelFile(file);
                } else {
                    fileContent = await readTextFile(file);
                }
                requestParts.push({ text: `\n\n--- FILE CONTENT ---\n${fileContent}\n--- END FILE CONTENT ---` });
            }

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: {
                    parts: requestParts
                },
                config: {
                    systemInstruction,
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            costInCredits: { type: Type.NUMBER },
                            description: { type: Type.STRING },
                            discountType: { type: Type.STRING, enum: [DiscountType.PERCENTAGE, DiscountType.FIXED] },
                            discountValue: { type: Type.NUMBER }
                        }
                    }
                }
            });

            const extractedData = JSON.parse(response.text.trim());
            
            const rewardDataForModal: Partial<Reward> = {
                id: `temp-${Date.now()}`,
                name: extractedData.name || '',
                costInCredits: extractedData.costInCredits || 0,
                description: extractedData.description || '',
                discountType: extractedData.discountType === DiscountType.PERCENTAGE ? DiscountType.PERCENTAGE : DiscountType.FIXED,
                discountValue: extractedData.discountValue || 0,
            };

            setRewardModalMode('create');
            setEditingReward(rewardDataForModal as Reward);
            setIsRewardModalOpen(true);

        } catch (error) {
            console.error("Reward creation from file error:", error);
            const errorMessage = error instanceof Error ? error.message : "Could not extract reward details from the file.";
            setAiFeedback({ type: 'error', message: `Error: ${errorMessage}` });
        } finally {
            setIsProcessingRewardFile(false);
            if (e.target) {
                e.target.value = '';
            }
        }
    };


    const renderUserManagement = () => (
        <div>
            <div className="flex justify-end mb-4">
                <button onClick={handleOpenCreateUserModal} className="flex items-center gap-2 bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-brand-secondary transition">
                    <PlusCircleIcon className="h-5 w-5"/>
                    Create New User
                </button>
            </div>
            <h3 className="text-xl font-semibold mb-4 text-brand-dark">Students</h3>
            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Department</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Semester</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">USN</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Total Credits</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {students.map((student: Student) => (
                            <tr key={student.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{student.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{student.email}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{student.department || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{student.semester || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{student.usn || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{student.totalCredits}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right space-x-2">
                                    <button onClick={() => handleOpenEditUserModal(student)} className="text-indigo-600 hover:text-indigo-900"><PencilIcon className="h-5 w-5"/></button>
                                    <button onClick={() => handleDeleteUser(student)} disabled={deletingId === student.id} className="text-red-600 hover:text-red-900 disabled:text-slate-300 disabled:cursor-wait">
                                       {deletingId === student.id ? (
                                            <svg className="animate-spin h-5 w-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        ) : (
                                            <TrashIcon className="h-5 w-5"/>
                                        )}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <h3 className="text-xl font-semibold mt-8 mb-4 text-brand-dark">Teachers</h3>
            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Department</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {teachers.map((teacher: Teacher) => {
                            const displayName = teacher.name.toLowerCase().startsWith('prof.') ? teacher.name : `Prof. ${teacher.name}`;
                            return (
                                <tr key={teacher.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{displayName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{teacher.email}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{teacher.department || 'N/A'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right space-x-2">
                                        <button onClick={() => handleOpenEditUserModal(teacher)} className="text-indigo-600 hover:text-indigo-900"><PencilIcon className="h-5 w-5"/></button>
                                        <button onClick={() => handleDeleteUser(teacher)} disabled={deletingId === teacher.id} className="text-red-600 hover:text-red-900 disabled:text-slate-300 disabled:cursor-wait">
                                            {deletingId === teacher.id ? (
                                                <svg className="animate-spin h-5 w-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                            ) : (
                                                <TrashIcon className="h-5 w-5"/>
                                            )}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
    
    const renderRewardManagement = () => (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-brand-dark">Manage Rewards</h3>
                <div className="flex items-center gap-4">
                     <button 
                        onClick={handleFileSelectForReward} 
                        disabled={isProcessingRewardFile} 
                        className="flex items-center justify-center gap-2 bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-slate-700 transition disabled:bg-slate-400 disabled:cursor-wait"
                    >
                        {isProcessingRewardFile ? (
                            <>
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Processing...</span>
                            </>
                        ) : (
                            <>
                                <SparklesIcon className="h-5 w-5"/>
                                <span>Create from File</span>
                            </>
                        )}
                    </button>
                    <button onClick={handleOpenCreateRewardModal} className="flex items-center gap-2 bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg hover:bg-brand-secondary transition">
                        <PlusCircleIcon className="h-5 w-5"/>
                        Add Reward
                    </button>
                </div>
            </div>
             {aiFeedback && (
                <div className={`mb-4 p-3 rounded-md text-sm whitespace-pre-wrap ${
                    aiFeedback.type === 'success' ? 'bg-emerald-100 text-emerald-800' :
                    aiFeedback.type === 'warning' ? 'bg-amber-100 text-amber-800' :
                    'bg-red-100 text-red-800'
                }`}>
                    {aiFeedback.message}
                </div>
            )}
            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Description</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Cost</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Discount</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {rewards.map((reward: Reward) => (
                            <tr key={reward.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{reward.name}</td>
                                <td className="px-6 py-4 text-sm text-slate-500 max-w-sm">
                                    <p className="truncate w-full">{reward.description}</p>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-semibold">{reward.costInCredits}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                    {reward.discountType === DiscountType.PERCENTAGE ? `${reward.discountValue}%` : `Fixed: ${reward.discountValue}`}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right space-x-2">
                                    <button onClick={() => handleOpenEditRewardModal(reward)} className="text-indigo-600 hover:text-indigo-900"><PencilIcon className="h-5 w-5"/></button>
                                    <button onClick={() => handleDeleteReward(reward)} disabled={deletingId === reward.id} className="text-red-600 hover:text-red-900 disabled:text-slate-300 disabled:cursor-wait">
                                        {deletingId === reward.id ? (
                                            <svg className="animate-spin h-5 w-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        ) : (
                                            <TrashIcon className="h-5 w-5"/>
                                        )}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );


    return (
        <>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, .txt"
            />
             <input
                type="file"
                ref={rewardFileInputRef}
                onChange={handleCreateRewardFromFile}
                className="hidden"
                accept="application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,.csv,.txt"
            />
            <UserFormModal 
                isOpen={isUserModalOpen}
                mode={userModalMode}
                userToEdit={editingUser}
                onClose={() => setIsUserModalOpen(false)}
                onSubmit={handleUserFormSubmit}
            />
            <RewardFormModal
                isOpen={isRewardModalOpen}
                mode={rewardModalMode}
                rewardToEdit={editingReward}
                onClose={() => setIsRewardModalOpen(false)}
                onSubmit={handleRewardFormSubmit}
            />
            <div className="space-y-8">
                <h2 className="text-3xl font-bold text-brand-dark">Admin Dashboard</h2>
                
                <div className="bg-white p-6 rounded-lg shadow-md border-t-4 border-brand-primary">
                    <h3 className="text-xl font-semibold mb-2 text-brand-dark flex items-center gap-2">
                        <SparklesIcon className="h-6 w-6 text-brand-primary" />
                        Admin AI Command Center
                    </h3>
                    <p className="text-sm text-slate-500 mb-4">
                        Automate user creation by uploading a roster file, or manage records with a typed command.
                    </p>
                    <div className="space-y-3">
                        <div className="relative">
                            <textarea
                                value={aiCommand}
                                onChange={(e) => setAiCommand(e.target.value)}
                                placeholder="e.g., 'Create users from file' OR 'Delete student Bob Williams and reward Free Xerox'."
                                rows={2}
                                className={`${adminInputClasses} ${isSpeechSupported ? 'pr-24' : 'pr-12'}`}
                                disabled={isProcessing}
                            />
                            <div className="absolute bottom-2.5 right-2.5 flex items-center space-x-2">
                                {isSpeechSupported && (
                                    <button
                                        type="button"
                                        onClick={handleToggleListening}
                                        className={`p-1 rounded-full transition-colors ${
                                            isListening
                                                ? 'text-red-600 bg-red-100 animate-pulse'
                                                : 'text-slate-500 hover:text-brand-primary bg-slate-100 hover:bg-indigo-100'
                                        }`}
                                        title={isListening ? "Stop listening" : "Start voice input"}
                                        disabled={isProcessing}
                                    >
                                        <MicrophoneIcon className="h-6 w-6" />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleFileSelect}
                                    className="p-1 text-slate-500 hover:text-brand-primary bg-slate-100 hover:bg-indigo-100 rounded-full transition-colors"
                                    title="Attach file"
                                    disabled={isProcessing}
                                >
                                    <PlusCircleIcon className="h-6 w-6" />
                                </button>
                            </div>
                        </div>

                        {selectedFile && <SelectedFileChip file={selectedFile} onRemove={handleRemoveFile} />}

                        {aiFeedback && (
                            <div className={`p-3 rounded-md text-sm whitespace-pre-wrap ${
                                aiFeedback.type === 'success' ? 'bg-emerald-100 text-emerald-800' :
                                aiFeedback.type === 'warning' ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                            }`}>
                                {aiFeedback.message}
                            </div>
                        )}
                        <button
                            onClick={handleProcessAiCommand}
                            disabled={isProcessing}
                            className="w-full flex items-center justify-center gap-2 bg-brand-primary text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-brand-secondary transition duration-300 disabled:bg-slate-400 disabled:cursor-wait"
                        >
                            {isProcessing ? (
                               <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Processing...
                               </>
                            ) : (
                                'Execute AI Command'
                            )}
                        </button>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-lg shadow-md">
                    <div className="border-b border-slate-200">
                        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                            <button
                                onClick={() => setActiveTab('users')}
                                className={`${activeTab === 'users' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} flex items-center whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                            >
                                <UserGroupIcon className="h-5 w-5 mr-2" /> User Management
                            </button>
                            <button
                                onClick={() => setActiveTab('rewards')}
                                className={`${activeTab === 'rewards' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} flex items-center whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                            >
                               <GiftIcon className="h-5 w-5 mr-2"/> Reward Management
                            </button>
                        </nav>
                    </div>
                    <div className="pt-6">
                        {activeTab === 'users' ? renderUserManagement() : renderRewardManagement()}
                    </div>
                </div>
            </div>
        </>
    );
};

export default AdminDashboard;