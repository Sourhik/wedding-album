import { GuestExperienceSection } from '../components/GuestExperienceSection';
import { GoldDivider } from '../components/Ornament';

export function QuizPage() {
  return (
    <div className="min-h-screen bg-[#4B1026] text-[#F7F0E8] pb-16">
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Interactive Game</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold mt-2">
            Wedding Puzzle Moment
          </h1>
          <GoldDivider />
        </div>
      </div>

      <GuestExperienceSection />
    </div>
  );
}
