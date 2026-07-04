
import React, { useState, useContext, useMemo, useRef, useEffect } from 'react';
import { AppContext } from '../../context/AppContext';
import { Student } from '../../types';
import { GoogleGenAI, Type } from "@google/genai";
import { SparklesIcon, PlusCircleIcon, PaperClipIcon, XCircleIcon, DocumentTextIcon, TableCellsIcon, PhotoIcon, MicrophoneIcon } from '../common/Icons';

declare var XLSX: any;

const inputClasses = "mt-1 block w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3.5 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/40 focus:bg-emerald-50 sm:text-sm";
const selectClasses = "mt-1 block w-full bg-white text-slate-900 border border-slate-300 rounded-lg pl-3.5 pr-10 py-2.5 placeholder-slate-400 transition duration-200 ease-in-out focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/40 focus:bg-emerald-50 sm:text-sm";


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


const TeacherDashboard: React.FC = () => {
    const [selectedStudent, setSelectedStudent] = useState<string>('');
    const [points, setPoints] = useState<string>('');
    const [reason, setReason] = useState<string>('');
    const [feedback, setFeedback] = useState<{type: 'success' | 'error', message: string} | null>(null);

    const [aiCommand, setAiCommand] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [aiFeedback, setAiFeedback] = useState<{ type: 'success' | 'error' | 'warning', message: string } | null>(null);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isListening, setIsListening] = useState(false);
    const [isSpeechSupported, setIsSpeechSupported] = useState(false);
    const recognitionRef = useRef<any>(null);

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
                if (event.error === 'not-allowed') {
                    setAiFeedback({ type: 'error', message: 'Microphone access was denied. Please allow it in your browser settings.' });
                } else {
                    setAiFeedback({ type: 'error', message: `An audio error occurred: ${event.error}` });
                }
                setIsListening(false);
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setAiCommand(prev => (prev ? prev + ' ' : '') + transcript);
            };

            recognitionRef.current = recognition;

            return () => {
                if (recognitionRef.current) {
                    recognitionRef.current.stop();
                }
            };
        } else {
            setIsSpeechSupported(false);
            console.warn("Speech recognition is not supported in this browser.");
        }
    }, []);

    if (!context) return <p>Loading context...</p>;

    const { loggedInUser, students, credits, addCredit } = context;

    const teacherCredits = useMemo(() => {
        return credits.filter(c => c.teacherId === loggedInUser?.id).map(c => {
            const student = students.find(s => s.id === c.studentId);
            return {...c, studentName: student?.name || 'Unknown Student'};
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [credits, loggedInUser, students]);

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

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        if (!selectedStudent || !points || !reason) {
            setFeedback({type: 'error', message: 'All fields are required.'});
            return;
        }
        const pointsNum = parseInt(points, 10);
        if (isNaN(pointsNum) || pointsNum <= 0) {
            setFeedback({type: 'error', message: 'Points must be a positive number.'});
            return;
        }

        let fileDataUrl: string | undefined = undefined;
        if (selectedFile) {
            fileDataUrl = await fileToDataURL(selectedFile);
        }

        addCredit(loggedInUser!.id, selectedStudent, pointsNum, reason, selectedFile?.name, selectedFile?.type, fileDataUrl);
        setFeedback({type: 'success', message: `Successfully awarded ${pointsNum} credits to ${students.find(s=>s.id === selectedStudent)?.name}!`});
        
        setSelectedStudent('');
        setPoints('');
        setReason('');
        handleRemoveFile();

        setTimeout(() => setFeedback(null), 5000);
    };

    const handleProcessCommand = async () => {
        if (!aiCommand.trim() && !selectedFile) {
            setAiFeedback({ type: 'error', message: 'Please enter a command or upload a file.' });
            return;
        }

        setIsProcessing(true);
        setAiFeedback(null);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const studentListString = students.map(s => `"${s.name}"`).join(', ');

            let fileContent: string | null = null;
            let imagePart: { inlineData: { mimeType: string; data: string; }; } | null = null;
            let fileDataUrl: string | undefined = undefined;

            if (selectedFile) {
                fileDataUrl = await fileToDataURL(selectedFile);
                const fileType = selectedFile.type;
                if (fileType.startsWith('image/')) {
                    const base64Data = fileDataUrl.split(',')[1];
                    imagePart = { inlineData: { mimeType: fileType, data: base64Data } };
                } else if (fileType.includes('sheet') || fileType.includes('excel') || selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls') || selectedFile.name.endsWith('.csv')) {
                    fileContent = await readExcelFile(selectedFile);
                } else { // Assume text-based
                    fileContent = await readTextFile(selectedFile);
                }
            }

            const systemInstruction = `You are the Intelligent Credit Allocation Engine for the Campus Credit System. Your core function is to interpret diverse input data (text, Excel, PDF summaries, images) from a teacher's command and assign a fair, appropriate number of credits to the specified students. You must move beyond simple lookups and apply contextual reasoning to determine credit value.

Implement the following internal logic for credit calculation:
1.  **Academic Performance (e.g., Percentages, Marks):** Use a scalable formula. If the input is an overall percentage, credits should scale (e.g., 90% may yield 50 credits, 50% may yield 10 credits). Use your own reasoned scale unless a specific scale is provided in the command.
2.  **Event Attendance/Participation:** If the command mentions event attendance, determine the complexity or importance of the event (e.g., a national competition vs. a small campus seminar) and assign credits accordingly (e.g., low complexity = 5 credits; high complexity = 25 credits).
3.  **Qualitative Contributions (Good Deeds/Benefit to College):** If the command and attached file (e.g., an image of a project, a text description of a service) detail a significant benefit or good deed, assign a high, discretionary credit amount (e.g., 30 to 50 credits) based on the perceived impact.

**CRITICAL RULE: No student shall ever be awarded zero (0) credits.** If your calculation results in zero or fewer credits for any reason (e.g., very low performance), you MUST override this and assign a minimum goodwill credit of 1 point. The reason should reflect this is a goodwill gesture.

When processing files, link student names/emails in the document to their full names from the provided student list. Your final output must be a structured JSON array. If you cannot identify a student or a reason to award credits, do not include them in the output. However, any student included in the output MUST have a 'points' value greater than 0.`;

            const userPrompt = `Teacher's Command: "${aiCommand || 'No command provided, analyze the attached file.'}"
${fileContent ? `\n\nAttached Document Content (in CSV format):\n---\n${fileContent}\n---` : ''}
\nAvailable Students: [${studentListString}].
\nPlease process the command and any attached document data to allocate credits and return a JSON array of the results.`;
            
            const contents: any = { parts: [{ text: userPrompt }] };
            if (imagePart) {
                contents.parts.push(imagePart);
            }

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash", // multimodal
                contents,
                config: {
                    systemInstruction,
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                studentName: { type: Type.STRING, description: "The full name of the student from the available list." },
                                points: { type: Type.NUMBER, description: "The number of credits to award." },
                                reason: { type: Type.STRING, description: "A brief, auto-generated reason for the award." }
                            },
                            required: ["studentName", "points", "reason"]
                        }
                    }
                }
            });

            const results = JSON.parse(response.text.trim());
            if (!Array.isArray(results) || results.length === 0) {
                throw new Error("The AI could not extract any actionable credit awards from the provided information. Please be more specific or check the file format.");
            }

            const awardedMessages: string[] = [];
            const errorMessages: string[] = [];
            results.forEach(award => {
                let { studentName, points, reason } = award;
                const targetStudent = students.find(s => s.name.toLowerCase() === studentName.toLowerCase());

                if (!targetStudent) {
                    errorMessages.push(`Student "${studentName}" not found in the system.`);
                    return;
                }
                
                let pointsNum = Number(points);

                if (isNaN(pointsNum)) {
                    errorMessages.push(`Invalid points value ('${points}') for ${studentName}.`);
                    return;
                }
                
                // Enforce the non-zero credit rule as a failsafe
                if (pointsNum <= 0) {
                    pointsNum = 1; // Assign minimum goodwill credit
                    reason = `(Minimum goodwill credit) ${reason}`;
                }

                addCredit(loggedInUser!.id, targetStudent.id, pointsNum, reason, selectedFile?.name, selectedFile?.type, fileDataUrl);
                awardedMessages.push(`${pointsNum} credits to ${targetStudent.name}`);
            });
            
            let finalMessage = '';
            let finalType: 'success' | 'error' | 'warning' = 'success';
            
            if (awardedMessages.length > 0) {
                finalMessage = `Success! ${awardedMessages.join('; ')}.`;
            }
            if (errorMessages.length > 0) {
                finalMessage += `\nErrors: ${errorMessages.join('; ')}.`;
                finalType = awardedMessages.length > 0 ? 'warning' : 'error';
            }

            setAiFeedback({ type: finalType, message: finalMessage.trim() });
            setAiCommand('');
            handleRemoveFile();

        } catch (error) {
            console.error("AI Command Error:", error);
            const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred while processing the command.";
            setAiFeedback({ type: 'error', message: `Error: ${errorMessage}` });
        } finally {
            setIsProcessing(false);
        }
    };

    const renderDocumentInfo = (credit: { documentName?: string; documentType?: string; documentContent?: string; }) => {
        if (!credit.documentName || !credit.documentContent) {
            return <span className="text-slate-400">N/A</span>;
        }
    
        let icon;
        const mimeType = credit.documentType || '';
        if (mimeType.startsWith('image/')) {
            icon = <PhotoIcon className="h-5 w-5 text-slate-500 flex-shrink-0" />;
        } else if (mimeType === 'application/pdf' || mimeType.includes('word')) {
            icon = <DocumentTextIcon className="h-5 w-5 text-slate-500 flex-shrink-0" />;
        } else if (mimeType.includes('sheet') || mimeType.includes('excel')) {
            icon = <TableCellsIcon className="h-5 w-5 text-slate-500 flex-shrink-0" />;
        } else {
            icon = <PaperClipIcon className="h-5 w-5 text-slate-500 flex-shrink-0" />;
        }
    
        return (
            <a 
              href={credit.documentContent}
              download={credit.documentName}
              className="flex items-center gap-2 text-brand-primary hover:underline"
              title={`Download ${credit.documentName}`}
            >
                {icon}
                <span className="truncate">{credit.documentName}</span>
            </a>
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

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-brand-dark">Teacher Dashboard</h2>

             <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,.csv,.txt"
            />

            <div className="bg-white p-6 rounded-lg shadow-md border-t-4 border-brand-primary">
                <h3 className="text-xl font-semibold mb-2 text-brand-dark flex items-center gap-2">
                    <SparklesIcon className="h-6 w-6 text-brand-primary" />
                    Intelligent Credit Allocation
                </h3>
                <p className="text-sm text-slate-500 mb-4">
                    Use natural language and/or upload a file (Excel, text, image) to award credits based on performance, attendance, or contributions.
                </p>
                <div className="space-y-3">
                    <div className="relative">
                        <textarea
                            value={aiCommand}
                            onChange={(e) => setAiCommand(e.target.value)}
                            placeholder="e.g., 'Award credits for the attached science fair results.'"
                            rows={3}
                            className={`${inputClasses} ${isSpeechSupported ? 'pr-24' : 'pr-12'}`}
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
                        onClick={handleProcessCommand}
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
                            'Process & Grant Credits'
                        )}
                    </button>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-brand-dark">Award Credits (Manual)</h3>
                <form onSubmit={handleManualSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="student" className="block text-sm font-medium text-slate-700">Select Student</label>
                        <select id="student" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} className={selectClasses}>
                            <option value="" disabled>-- Select a student --</option>
                            {students.map((student: Student) => (
                                <option key={student.id} value={student.id}>{student.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="points" className="block text-sm font-medium text-slate-700">Points</label>
                        <input type="number" id="points" value={points} onChange={e => setPoints(e.target.value)} min="1" className={inputClasses}/>
                    </div>
                    <div>
                        <label htmlFor="reason" className="block text-sm font-medium text-slate-700">Reason</label>
                        <textarea id="reason" value={reason} onChange={e => setReason(e.target.value)} rows={3} className={inputClasses}></textarea>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-700">Attach Document (Optional)</label>
                        {selectedFile ? (
                            <SelectedFileChip file={selectedFile} onRemove={handleRemoveFile} />
                        ) : (
                            <button
                                type="button"
                                onClick={handleFileSelect}
                                className="mt-1 w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-lg py-3 px-4 text-sm font-semibold text-slate-500 hover:border-brand-primary hover:text-brand-primary transition"
                            >
                                <PaperClipIcon className="h-5 w-5" />
                                Upload PDF, Excel, Word, or Photo
                            </button>
                        )}
                    </div>
                    {feedback && (
                        <div className={`p-3 rounded-md text-sm ${feedback.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                            {feedback.message}
                        </div>
                    )}
                    <div>
                        <button type="submit" className="w-full bg-brand-accent text-white font-semibold py-2 px-4 rounded-lg hover:bg-emerald-600 transition duration-300">
                            Award Credits
                        </button>
                    </div>
                </form>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-brand-dark">Credit History</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Student</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Points</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Reason</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Document</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {teacherCredits.map(credit => (
                                <tr key={credit.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{new Date(credit.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{credit.studentName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-emerald-600 font-bold">+{credit.points}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{credit.reason}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 max-w-xs">{renderDocumentInfo(credit)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default TeacherDashboard;