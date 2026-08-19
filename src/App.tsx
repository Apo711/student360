import React, { useState, useEffect } from 'react';
import { NavTab } from './types';
import { ToastProvider, useToast } from './context/ToastContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { QuickLogModal } from './components/QuickLogModal';
import { SearchModal } from './components/SearchModal';

// Views
import { DashboardView } from './views/DashboardView';
import { StudentsView } from './views/StudentsView';
import { StudentDetailView } from './views/StudentDetailView';
import { TeachingTodayView } from './views/TeachingTodayView';
import { QuickLogsView } from './views/QuickLogsView';
import { AttendanceView } from './views/AttendanceView';
import { SeatingView } from './views/SeatingView';
import { WorksheetsView } from './views/WorksheetsView';
import { WeekendView } from './views/WeekendView';
import { AiChatView } from './views/AiChatView';
import { BackupView } from './views/BackupView';

function AppContent() {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Global Working Date (Default to today YYYY-MM-DD)
  const [currentDate, setCurrentDate] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10);
  });

  // Global Modals
  const [isQuickLogOpen, setIsQuickLogOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // Global Keyboard Shortcuts (N for QuickLog, / for Search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input or textarea
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setIsQuickLogOpen(true);
      } else if (e.key === '/') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle Tab Switch
  const handleTabChange = (tab: NavTab) => {
    setCurrentTab(tab);
    // If switching away from students tab, reset selected student
    if (tab !== 'students') {
      setSelectedStudentId(null);
    }
  };

  // Handle selecting a student
  const handleSelectStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setCurrentTab('students');
  };

  // Render view based on state
  const renderCurrentView = () => {
    if (currentTab === 'students' && selectedStudentId) {
      return (
        <StudentDetailView
          studentId={selectedStudentId}
          currentDate={currentDate}
          onBack={() => setSelectedStudentId(null)}
        />
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <DashboardView
            currentDate={currentDate}
            onNavigateTab={handleTabChange}
            onOpenQuickLog={() => setIsQuickLogOpen(true)}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'students':
        return <StudentsView onSelectStudent={handleSelectStudent} />;
      case 'teaching':
        return (
          <TeachingTodayView
            currentDate={currentDate}
            onOpenQuickLog={() => setIsQuickLogOpen(true)}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'quick_logs':
        return (
          <QuickLogsView
            currentDate={currentDate}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'attendance':
        return (
          <AttendanceView
            currentDate={currentDate}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'seating':
        return (
          <SeatingView
            currentDate={currentDate}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'worksheets':
        return (
          <WorksheetsView
            currentDate={currentDate}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'weekend':
        return (
          <WeekendView
            currentDate={currentDate}
            onSelectStudent={handleSelectStudent}
          />
        );
      case 'ai_chat':
        return <AiChatView onSelectStudent={handleSelectStudent} />;
      case 'backup':
        return <BackupView />;
      default:
        return (
          <DashboardView
            currentDate={currentDate}
            onNavigateTab={handleTabChange}
            onOpenQuickLog={() => setIsQuickLogOpen(true)}
            onSelectStudent={handleSelectStudent}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F8FAFC] font-sans text-[#1E293B] antialiased selection:bg-blue-100 selection:text-blue-900">
      {/* Left Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleTabChange}
        onOpenQuickLog={() => setIsQuickLogOpen(true)}
      />

      {/* Main App Container */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          currentDate={currentDate}
          onDateChange={setCurrentDate}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenQuickLog={() => setIsQuickLogOpen(true)}
        />

        {/* Scrollable Bento Grid View Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 scrollbar-thin">
          <div className="max-w-7xl mx-auto">{renderCurrentView()}</div>
        </main>
      </div>

      {/* Global Quick Log Modal (Shortcut N) */}
      <QuickLogModal
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        currentDate={currentDate}
      />

      {/* Global Smart Search Modal (Shortcut /) */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectStudent={handleSelectStudent}
        onNavigateTab={handleTabChange}
      />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
