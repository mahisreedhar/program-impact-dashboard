import { NavLink, useLocation } from 'react-router';
import { usePermissions } from '../auth';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';
import { QuestionBankTab } from '../surveys/QuestionBankTab';
import { SurveyBuilderTab } from '../surveys/SurveyBuilderTab';

/**
 * Surveys workspace hosting the global Question Bank and project-scoped Survey Builder.
 */
export function SurveysPage() {
  const { pathname } = useLocation();
  const { hasGlobalPermission } = usePermissions();

  const activeTab: 'question-bank' | 'builder' = pathname.endsWith('/question-bank')
    ? 'question-bank'
    : pathname.endsWith('/builder')
      ? 'builder'
      : hasGlobalPermission('manage_question_bank')
        ? 'question-bank'
        : 'builder';

  return (
    <section aria-labelledby="surveys-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="surveys-heading" className="text-2xl font-semibold text-stone-900">
            Surveys
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage reusable global questions and project-specific survey sections and rules.
          </p>
        </div>
        {activeTab === 'builder' && <ProjectSwitcher />}
      </div>

      <nav
        aria-label="Survey workspace sections"
        className="flex flex-wrap gap-2 border-b border-stone-200 pb-3"
      >
        <NavLink
          to="/surveys/question-bank"
          aria-current={activeTab === 'question-bank' ? 'page' : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === 'question-bank'
              ? 'bg-emerald-50 text-emerald-800'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          Question Bank
        </NavLink>
        <NavLink
          to="/surveys/builder"
          aria-current={activeTab === 'builder' ? 'page' : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === 'builder'
              ? 'bg-emerald-50 text-emerald-800'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          Project Survey Builder
        </NavLink>
      </nav>

      {activeTab === 'question-bank' ? <QuestionBankTab /> : <SurveyBuilderTab />}
    </section>
  );
}
