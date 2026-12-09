const catalog = [
  ['leadership', 'Leadership & Management', 'Explore leadership decisions, coaching approaches and management priorities.', 'violet', [
    ['Coach a high performer with a bad attitude', 'Coach a positive employee who struggles to perform'],
    ['Be short-staffed for a month', 'Train three new employees at once'],
    ['Have unlimited budget', 'Have unlimited staffing'],
    ['Give difficult feedback', 'Receive difficult feedback'],
    ['Spend your day with upset members', 'Spend your day with upset employees'],
    ['Manage a highly experienced team resistant to change', 'Manage an inexperienced team eager to learn'],
    ['Be known for getting results', 'Be known for building people'],
    ['Solve employee conflict all day', 'Solve member complaints all day'],
    ['Have too much accountability', 'Have too little authority'],
    ['Promote from within', 'Hire the perfect external candidate'],
  ]],
  ['branch', 'Branch Life Edition', 'Everyday branch challenges and relatable credit union scenarios.', 'blue', [
    ['Lose internet for two hours', 'Have the drive-thru system go down for two hours'],
    ['Handle a busy Monday morning', 'Handle a Friday afternoon before a holiday'],
    ['Work the teller line all day', 'Answer phones all day'],
    ['Be down two employees unexpectedly', 'Have two brand-new employees on their first day'],
    ['Process loans all day', 'Open new accounts all day'],
    ['Have a member who talks for 30 minutes', 'Have a member who complains for 30 minutes'],
    ['Be the only key holder available on a Saturday', 'Be the only person trained on a critical process'],
    ['Have a lobby full of members', 'Have 100 unread emails'],
    ['Work without coffee for a day', 'Work without Outlook for a day'],
    ['Explain a fee', 'Explain why a system is down'],
  ]],
  ['team', 'Team Building', 'Spark conversations about team culture, recognition, development and collaboration.', 'green', [
    ['Have a team lunch every week', 'Have an extra hour of PTO every month'],
    ['Receive public recognition', 'Receive private praise from your leader'],
    ['Be the funniest person on your team', 'Be the smartest person on your team'],
    ['Mentor a new employee', 'Be mentored by a senior leader'],
    ['Lose your best employee to a promotion', 'Keep them in their current role'],
    ['Work with people who challenge you', 'Work with people who always agree with you'],
    ['Inherit a strong team with poor culture', 'Inherit a weak team with great culture'],
    ['Know everything about operations', 'Know everything about leadership'],
  ]],
  ['credit-union', 'This or That: Credit Union Edition', 'Choose between familiar credit union responsibilities and operational challenges.', 'ochre', [
    ['Approve every loan for one day', 'Deny every loan for one day'],
    ['Open accounts all day', 'Close accounts all day'],
    ['Handle fraud cases', 'Handle collections issues'],
    ['Answer member emails all day', 'Answer member phone calls all day'],
    ['Perform an audit', 'Be audited'],
    ['Handle compliance training', 'Handle product training'],
    ['Be the compliance expert', 'Be the sales expert'],
    ['Find a $1,000 outage', 'Discover a policy violation'],
  ]],
  ['funny-manager', 'Funny Manager Edition', 'Lighthearted and relatable dilemmas for managers and workplace leaders.', 'teal', [
    ['Attend a 4-hour meeting with no agenda', 'Attend a 1-hour meeting that should have been an email'],
    ['Get 50 Teams messages in one hour', 'Get 50 emails in one hour'],
    ['Have every employee ask the same question repeatedly', 'Have every employee never ask questions at all'],
    ['Wear a mascot costume at a community event', 'Sing karaoke at the next leadership meeting'],
    ['Have your manager shadow you for a day', 'Have your entire team shadow you for a day'],
    ['Explain technology to a member', 'Explain technology to a senior executive'],
    ['Accidentally reply-all', 'Accidentally join a Teams meeting with your camera on'],
    ['Have a branch pet', 'Have a branch theme song'],
  ]],
  ['debate', 'Debate-Worthy Questions', 'Thought-provoking choices designed to encourage meaningful discussion and differing perspectives.', 'berry', [
    ['Have high member satisfaction', 'Have high employee engagement', 'If you could only choose one.'],
    ['Hire for attitude', 'Hire for experience'],
    ['Be respected', 'Be liked'],
    ['Focus on growth', 'Focus on efficiency'],
    ['Have complete transparency', 'Have complete consistency'],
    ['Be the best branch in the region', 'Have the most engaged team in the region'],
    ['Coach someone to success', 'Recruit someone already successful'],
    ['Prevent one major problem', 'Create one major opportunity'],
  ]],
  ['lightning', 'Lightning Round', 'Finish a meeting or training session with quick, entertaining choices.', 'indigo', [
    ['Early bird', 'Night owl'],
    ['Inbox zero', 'Controlled chaos'],
    ['Coffee', 'Soda'],
    ['Drive-thru', 'Lobby'],
    ['Teams chat', 'Email'],
    ['Spreadsheet', 'PowerPoint'],
    ['Recognition', 'Reward'],
    ['Planning', 'Improvising'],
    ['Process', 'People'],
    ['Leadership books', 'Leadership podcasts'],
  ], 'This or that?'],
];

export const questions = new Map();
export const builtInDecks = catalog.map(([id, title, description, theme, pairs, heading]) => {
  const questionIds = pairs.map(([a, b, context], index) => {
    const questionId = `${id}-${index + 1}`;
    questions.set(questionId, { id: questionId, category: id, a, b, context });
    return questionId;
  });
  return { id, title, description, theme, heading, questionIds, builtIn: true };
});

export function deckQuestions(deck) {
  return deck.builtIn ? deck.questionIds.map(id => questions.get(id)) : deck.questions;
}
