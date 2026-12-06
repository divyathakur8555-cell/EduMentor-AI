export const TUTOR_CATEGORIES = [
  { id: 'concept', label: 'Concept Guide', description: 'Clear first-principles explanations' },
  { id: 'problem_solver', label: 'Step-by-Step Solver', description: 'Guided problem walkthroughs' },
  { id: 'quiz', label: 'Practice Quiz', description: 'Active recall & mini-quizzes' },
  { id: 'exam_prep', label: 'Exam Prep', description: 'High-yield revision & key traps' },
  { id: 'coding', label: 'Code & CS Tutor', description: 'Algorithms, debugging & complexity' },
  { id: 'casual', label: 'Study Buddy', description: 'Encouraging informal Q&A' },
];

export const SUBJECT_OPTIONS = [
  'General',
  'Mathematics',
  'Computer Science',
  'Physics',
  'Biology',
  'Chemistry',
  'Economics',
  'History',
  'Literature',
];

export const DIFFICULTY_LEVELS = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export const LEARNING_STYLES = [
  { id: 'step_by_step', label: 'Step-by-Step' },
  { id: 'visual', label: 'Visual & Analogies' },
  { id: 'concise', label: 'Concise Bullet Points' },
  { id: 'socratic', label: 'Socratic (Guided Questions)' },
];

export const QUICK_STUDY_PROMPTS = [
  {
    title: 'Calculus Intuition',
    subject: 'Mathematics',
    category: 'concept',
    prompt: 'Explain the intuition behind derivatives and integrals using a real-world motion example.',
  },
  {
    title: 'Binary Search Bug Check',
    subject: 'Computer Science',
    category: 'coding',
    prompt: 'Walk me through binary search in Python and explain common off-by-one boundary bugs.',
  },
  {
    title: 'Biology Quiz Me',
    subject: 'Biology',
    category: 'quiz',
    prompt: 'Quiz me on cellular respiration and ATP production with 3 progressive questions.',
  },
  {
    title: 'Macroeconomics Revision',
    subject: 'Economics',
    category: 'exam_prep',
    prompt: 'Create a high-yield exam revision sheet on monetary policy vs. fiscal policy.',
  },
];
