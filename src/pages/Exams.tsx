import AppNavigation from '@/components/AppNavigation';
import ExamReminders from '@/components/ExamReminders';

export default function Exams() {
  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <AppNavigation />
      <main className="container py-6 md:py-8">
        <ExamReminders />
      </main>
    </div>
  );
}