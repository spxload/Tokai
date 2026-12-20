import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import type { StepQuiz } from '../../data/lessonEngine/types';

interface Props {
  quiz: StepQuiz;
  contextKey: string;
  isSolved: boolean;
  onSolved: (quizId: string) => void;
}

export function StepQuizCard({ quiz, contextKey, isSolved, onSolved }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setSelected(null);
    setShowHint(false);
  }, [quiz.id, contextKey]);

  const isCorrect = selected === quiz.correctId;

  const handlePick = (optionId: string) => {
    setSelected(optionId);
    if (optionId === quiz.correctId) {
      onSolved(quiz.id);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#146c32]">
          Проверь себя
          {isSolved && <span className="font-sans font-semibold text-[#146c32]">· Зачтено</span>}
        </div>
        {quiz.hint && (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b584f] hover:text-[#1f211d] cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {showHint ? 'Скрыть подсказку' : 'Подсказка'}
          </button>
        )}
      </div>

      <h3 className="text-sm sm:text-base font-extrabold text-[#1f211d] leading-snug">{quiz.question}</h3>

      {showHint && quiz.hint && (
        <div className="bg-[#fef3c7]/85 border border-[#d97706] rounded-lg px-3 py-2 text-xs text-[#78350f]">
          {quiz.hint}
        </div>
      )}

      <div className="space-y-1.5">
        {quiz.options.map((opt) => {
          const picked = selected === opt.id;
          const correctPicked = picked && opt.id === quiz.correctId;
          const wrongPicked = picked && opt.id !== quiz.correctId;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handlePick(opt.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                correctPicked
                  ? 'bg-[#dcfce7]/90 border-[#16a34a] text-[#14532d]'
                  : wrongPicked
                  ? 'bg-[#fee2e2]/90 border-[#dc2626] text-[#991b1b]'
                  : 'bg-[#f8f4ea]/85 border-[#c7bfb0] text-[#1f211d] hover:bg-[#efe9da] hover:border-[#757166]'
              }`}
            >
              <span>{opt.label}</span>
              {correctPicked && <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />}
              {wrongPicked && <XCircle className="w-4 h-4 text-[#dc2626] shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed border ${
            isCorrect
              ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
              : 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b]'
          }`}
        >
          <strong className="block mb-0.5">{isCorrect ? 'Верно!' : 'Не совсем так:'}</strong>
          {isCorrect ? quiz.correctFeedback : quiz.wrongFeedback}
        </div>
      )}
    </section>
  );
}
