/* GapFinder quiz content.
   8 areas x 3 questions. Each option has a score: 2 = strong, 1 = partly, 0 = missing,
   null = not counted (for example "Prefer not to say").
   An area's card color comes from the average of its counted answers:
   1.5 or more = Strong, 0.75 or more = Partly there, below 0.75 = Missing.
   Notes quote what colleges and Washington state pages say. No invented statistics. */

export type Score = 0 | 1 | 2 | null;
export interface Option { label: string; score: Score; short: string }
export interface Question { q: string; options: Option[]; tip: string; multi?: boolean; hint?: string }
export interface Area { id: string; label: string; title: string; look: string; note: string; src: [string, string]; questions: Question[] }
export interface Resource { name: string; by: string; why: string; url: string }

function o(label: string, score: Score, short?: string): Option { return { label, score, short: short || label }; }

export const AREAS: Area[] = [
  { id: 'classes', label: 'Classes and grades', title: 'How hard your classes are',
    look: 'Challenging classes for your school, with steady or rising grades',
    note: 'UW looks at how challenging your classes are and whether your grades rise over time. Stanford looks for challenging coursework.',
    src: ['UW', 'https://admit.washington.edu/apply/first-year/holistic-review/'],
    questions: [
      { q: 'Which math class are you in this year?',
        options: [o('Advanced or accelerated math (like Algebra 1 or higher)', 2, 'Advanced math'), o('Grade-level math', 1, 'Grade-level math'), o('Not sure', null, 'Math: not sure')],
        tip: 'Ask your math teacher which class fits you next year, and whether an advanced path is open to you.' },
      { q: 'What grades have you mostly gotten this year?',
        options: [o('Mostly A\u2019s', 2), o('Mostly A\u2019s and B\u2019s', 2), o('Mostly B\u2019s and C\u2019s', 1), o('Mostly lower than C', 0, 'Grades below C'), o('Prefer not to say', null, 'Grades: not shared')],
        tip: 'Pick the class where your grade is lowest and ask that teacher for one thing to work on.' },
      { q: 'Are you taking any advanced, honors, or accelerated classes this year?',
        options: [o('Two or more', 2, '2+ advanced classes'), o('One', 1, '1 advanced class'), o('None', 0, 'No advanced classes'), o('My school doesn\u2019t offer them', null, 'None offered')],
        tip: 'Ask your counselor which advanced or honors classes you could take next year.' }
    ] },
  { id: 'activities', label: 'Activities', title: 'Activities you go deep in',
    look: 'One or two activities kept up over time',
    note: 'Stanford says depth in one or two activities can show more passion than five or six clubs.',
    src: ['Stanford', 'https://admission.stanford.edu/apply/overview/index.html'],
    questions: [
      { q: 'Which of these do you do outside class?', multi: true, hint: 'Pick all that apply.',
        options: [o('Sports', 2), o('Music, art, drama, or dance', 2, 'Arts'), o('A club or team at school', 2, 'School club'), o('Coding, building, or science projects', 2, 'Projects'),
                  o('A religious or community group', 2, 'Community group'), o('Something else', 2), o('None right now', 0, 'No activities yet')],
        tip: 'Try one activity that sounds fun this month. School clubs are free and easy to join.' },
      { q: 'In total, how many hours a week do you spend on activities you chose?',
        options: [o('5 hours or more', 2, '5+ hrs/week'), o('2 to 4 hours', 1, '2\u20134 hrs/week'), o('Less than 2 hours', 0, 'Under 2 hrs/week')],
        tip: 'Set aside a regular time each week for an activity you like, even 2 hours.' },
      { q: 'How long have you done your main activity?',
        options: [o('2 years or more', 2, '2+ years'), o('About a year', 1, 'About a year'), o('Less than a year', 1, 'Under a year'), o('I don\u2019t have one yet', 0, 'No main activity')],
        tip: 'Pick one activity you like and stick with it through the school year.' }
    ] },
  { id: 'lead', label: 'Leading and helping', title: 'Leading and helping others',
    look: 'A role, regular helping, or real responsibility at home or work',
    note: 'UW looks for community service, leadership, and significant responsibility in a family, community, or job. Stanford says work and family duties count as much as other activities.',
    src: ['UW', 'https://admit.washington.edu/apply/first-year/holistic-review/'],
    questions: [
      { q: 'Have you had a role like captain, organizer, leader, or helper in an activity?',
        options: [o('Yes, I led or organized something', 2, 'Led something'), o('I\u2019ve helped run things', 1, 'Helped run things'), o('Not yet', 0, 'No role yet')],
        tip: 'Offer to help run one event or teach a newcomer in your activity.' },
      { q: 'How often do you volunteer or help out in your community?',
        options: [o('Monthly or more', 2, 'Volunteers monthly'), o('A few times a year', 1, 'Volunteers sometimes'), o('Not yet', 0, 'No volunteering yet')],
        tip: 'Pick one way to help every month, like tutoring a younger student or helping at a library.' },
      { q: 'Do you have regular family responsibilities or a job (like caring for siblings, cooking, or a family business)?',
        options: [o('Yes, every week', 2, 'Weekly family duties'), o('Sometimes', 1, 'Some family duties'), o('No', null, 'No family duties'), o('Prefer not to say', null, 'Family: not shared')],
        tip: 'Write down your family duties and the hours they take. Colleges count them as real responsibility.' }
    ] },
  { id: 'writing', label: 'Reading and writing', title: 'Something to write about',
    look: 'Reads often and can explain an experience and what it taught them',
    note: 'Harvard and Stanford ask how your experiences shaped you, in answers from about 35 words (Yale) up to 650 words (Common App essay).',
    src: ['Harvard', 'https://college.harvard.edu/resources/faq/what-included-harvard-supplement'],
    questions: [
      { q: 'How many hours a week do you read for fun? (Books, articles, and comics all count.)',
        options: [o('3 hours or more', 2, 'Reads 3+ hrs'), o('1 to 2 hours', 1, 'Reads 1\u20132 hrs'), o('Less than 1 hour', 0, 'Reads under 1 hr')],
        tip: 'Read something you enjoy for 20 minutes, three times a week.' },
      { q: 'How often do you write something that isn\u2019t homework (a journal, story, or notes)?',
        options: [o('Most weeks', 2, 'Writes weekly'), o('Sometimes', 1, 'Writes sometimes'), o('Rarely or never', 0, 'Rarely writes')],
        tip: 'Write a few sentences a week about something you noticed or learned.' },
      { q: 'After you do something big (a game, project, or trip), do you think about what you learned?',
        options: [o('Usually', 2, 'Reflects usually'), o('Sometimes', 1, 'Reflects sometimes'), o('Rarely', 0, 'Rarely reflects')],
        tip: 'After something you do, write 2 or 3 sentences about what changed for you.' }
    ] },
  { id: 'teachers', label: 'Teachers and support', title: 'Teachers who know you',
    look: 'Two teachers who know them, and asks for help early',
    note: 'Harvard, Stanford, Yale, and MIT each ask for two teacher letters, and Yale says teachers write about curiosity and effect on the classroom.',
    src: ['Harvard', 'https://college.harvard.edu/admissions/apply/first-year-applicants'],
    questions: [
      { q: 'How many teachers know you and your work well?',
        options: [o('Two or more', 2, '2+ teachers know me'), o('One', 1, '1 teacher knows me'), o('None yet', 0, 'No teacher yet'), o('Not sure', 0, 'Teachers: not sure')],
        tip: 'Stop by a teacher after class to ask a question or get feedback on your work.' },
      { q: 'When you\u2019re stuck on something in class, what do you usually do?',
        options: [o('Ask my teacher soon', 2, 'Asks teacher'), o('Ask a friend or look it up', 1, 'Asks a friend'), o('Wait and hope it makes sense', 0, 'Waits'), o('Skip it', 0, 'Skips it')],
        tip: 'Next time something doesn\u2019t make sense, ask your teacher that same day, after class.' },
      { q: 'Have you talked with your school counselor this year?',
        options: [o('Yes, about my classes or plans', 2, 'Met counselor'), o('Just to say hi', 1, 'Said hi to counselor'), o('No', 0, 'Not met counselor')],
        tip: 'Introduce yourself to your counselor and ask what they can help with.' }
    ] },
  { id: 'study', label: 'Study habits', title: 'A study routine',
    look: 'Tracks homework, studies over several days, and has a set routine',
    note: 'A university learning center says testing yourself from memory works better than rereading notes, and recommends planning study time in a planner.',
    src: ['UNC Learning Center', 'https://learningcenter.unc.edu/tips-and-tools/math-and-physics-learning-strategies'],
    questions: [
      { q: 'How do you keep track of homework and due dates?',
        options: [o('A planner or app I check every day', 2, 'Daily planner'), o('I write it down sometimes', 1, 'Writes it down sometimes'), o('I keep it in my head', 0, 'In my head'), o('I don\u2019t keep track', 0, 'Doesn\u2019t track')],
        tip: 'Write homework and due dates in one place every day.' },
      { q: 'How do you usually get ready for a test?',
        options: [o('Short sessions over a few days, quizzing myself', 2, 'Studies over days'), o('I reread my notes', 1, 'Rereads notes'), o('The night before', 1, 'Night before'), o('I don\u2019t really study', 0, 'Doesn\u2019t study')],
        tip: 'Start 3 days before a test. Close your notes, write what you remember, then check.' },
      { q: 'Do you have a set time and place for homework?',
        options: [o('Yes, most days', 2, 'Set homework time'), o('Sometimes', 1, 'Homework time sometimes'), o('No', 0, 'No set time')],
        tip: 'Pick a set time and place for homework each day, and keep your phone in another room.' }
    ] },
  { id: 'plans', label: 'Plans and future', title: 'Your plans for the future',
    look: 'Started a High School and Beyond Plan and is exploring careers and colleges',
    note: 'Washington students start a High School and Beyond Plan in 7th or 8th grade with a career interest survey.',
    src: ['OSPI', 'https://ospi.k12.wa.us/student-success/graduation/high-school-and-beyond-plan'],
    questions: [
      { q: 'Have you started your High School and Beyond Plan (the career interest survey in SchooLinks)?',
        options: [o('Yes', 2, 'Plan started'), o('I started it', 1, 'Plan begun'), o('Not yet', 0, 'No plan yet'), o('Not sure', 0, 'Plan: not sure')],
        tip: 'Ask your counselor for your SchooLinks login and take the career interest survey.' },
      { q: 'Can you name one or two careers you\u2019re curious about?',
        options: [o('Yes, and I\u2019ve looked into one', 2, 'Explored a career'), o('Yes, I can name some', 1, 'Can name careers'), o('Not yet', 0, 'No careers yet')],
        tip: 'Look up one career you\u2019re curious about: what the job is like and what school it takes.' },
      { q: 'Have you looked up or visited a college?',
        options: [o('I\u2019ve visited one', 2, 'Visited a college'), o('I\u2019ve looked one up online', 1, 'Looked one up'), o('Not yet', 0, 'No college yet')],
        tip: 'Look at one college\u2019s website with a family member, or take a free virtual tour.' }
    ] },
  { id: 'money', label: 'Paying for college and AI', title: 'Paying for college and using AI',
    look: 'Knows about aid, has talked with family, and keeps schoolwork their own',
    note: 'College Bound can cover tuition at Washington public colleges for students who qualify. Yale says text-generating software can get an admission revoked.',
    src: ['WSAC', 'https://wsac.wa.gov/college-bound'],
    questions: [
      { q: 'Do you know if you\u2019re signed up for the College Bound Scholarship?',
        options: [o('Yes, I\u2019m enrolled', 2, 'In College Bound'), o('My counselor said it doesn\u2019t apply to me', 2, 'Checked College Bound'), o('I haven\u2019t checked', 0, 'College Bound: not checked'), o('Not sure', 0, 'College Bound: not sure')],
        tip: 'Ask your counselor to check your College Bound status.' },
      { q: 'Has your family talked about how college could be paid for?',
        options: [o('Yes', 2, 'Talked about costs'), o('A little', 1, 'Talked a little'), o('Not yet', 0, 'Not talked yet'), o('Prefer not to say', null, 'Costs: not shared')],
        tip: 'Try one college\u2019s net price calculator with your family.' },
      { q: 'When you use AI for schoolwork, which is closest to what you do?',
        options: [o('I write first, then use it to check', 2, 'Writes first'), o('I don\u2019t use it', 2, 'No AI'), o('I ask it for ideas, then write my own', 1, 'AI for ideas'), o('It writes parts for me', 0, 'AI writes parts')],
        tip: 'Write your own draft first, then use AI only to ask questions or check mistakes.' }
    ] }
];

/* Resources (every link checked).
   by = who the advice comes from, so students can tell a college office from a student blog. */
function r(name: string, by: string, why: string, url: string): Resource { return { name, by, why, url }; }
export const RESOURCES: Record<string, Resource[]> = {
  classes: [
    r('Khan Academy Math', 'Nonprofit', 'Free practice for every math level, so you are ready to move up.', 'https://www.khanacademy.org/math'),
    r('Selecting high school classes for college', 'Khan Academy, with college admissions officers', 'How to choose classes that prepare you for college.', 'https://www.khanacademy.org/college-careers-more/college-admissions/making-high-school-count/high-school-classes/a/selecting-high-school-classes-in-preparation-for-college'),
    r('UW: Preparing for college', 'UW admissions office', 'The high school classes UW requires (CADRs), so you can plan ahead.', 'https://admit.washington.edu/apply/preparing-for-college/'),
    r('Stanford: Preparing for Stanford academics', 'Stanford admissions office', 'The kind of coursework Stanford recommends.', 'https://admission.stanford.edu/apply/first-year/prepare.html')
  ],
  activities: [
    r('MIT: Extracurricular activities', 'MIT admissions office', 'Choose activities because they delight and challenge you, not to look impressive.', 'https://mitadmissions.org/apply/prepare/activities/'),
    r('\u201cSpreading yourself too thin\u201d', 'College student (MIT blog, 2007)', 'An MIT student on why a few activities beat a long list.', 'https://mitadmissions.org/blogs/entry/spreading_yourself_too_thin/'),
    r('KCLS Teens', 'King County Library System', 'Free teen clubs, programs, and events at your local library.', 'https://kcls.org/teens/'),
    r('WSU 4-H King County', 'Washington State University Extension', 'Hands-on clubs in science, civic engagement, and more, with adult mentors.', 'https://extension.wsu.edu/king/4-h'),
    r('Boys & Girls Clubs of Bellevue', 'Nonprofit', 'After-school programs, sports, and clubs.', 'https://www.bgcbellevue.org/')
  ],
  lead: [
    r('UW: Holistic review', 'UW admissions office', 'Service, leadership, and responsibility at home or work all count.', 'https://admit.washington.edu/apply/first-year/holistic-review/'),
    r('Stanford: Holistic admission', 'Stanford admissions office', 'Work and family responsibilities count as much as other activities.', 'https://admission.stanford.edu/apply/overview/index.html'),
    r('DoSomething.org', 'Nonprofit', 'Volunteer projects designed for young people.', 'https://www.dosomething.org/'),
    r('WSU 4-H King County', 'Washington State University Extension', '4-H clubs encourage members to take on leadership roles.', 'https://extension.wsu.edu/king/4-h')
  ],
  writing: [
    r('KCLS', 'King County Library System', 'Free books, e-books, and teen reading programs.', 'https://kcls.org/'),
    r('Common App essay prompts', 'Common App', 'The real prompts, so you know what you will write about later.', 'https://www.commonapp.org/apply/essay-prompts/'),
    r('Yale: Essays', 'Yale admissions office', 'What Yale readers hope to learn from an essay.', 'https://admissions.yale.edu/essays'),
    r('\u201cmy MIT admissions essays\u201d', 'College student (MIT blog)', 'A current MIT student shares the essays they wrote and why.', 'https://mitadmissions.org/blogs/entry/my-mit-admissions-essays/')
  ],
  teachers: [
    r('Yale: Recommendation letters', 'Yale admissions office', 'Why letters should come from teachers who know you well.', 'https://admissions.yale.edu/recommendation-letters'),
    r('MIT: How to write good letters of recommendation', 'MIT admissions office (written for teachers)', 'Teachers need specific stories about you, which comes from taking part and asking questions.', 'https://mitadmissions.org/apply/parents-educators/writingrecs/'),
    r('ASCA: What school counselors do', 'American School Counselor Association', 'What your school counselor can help you with.', 'https://www.schoolcounselor.org/About-School-Counseling/School-Counselor-Roles-Ratios'),
    r('\u201cmiddle school\u201d', 'College students (MIT blog)', 'Two MIT students on getting through a hard middle school experience.', 'https://mitadmissions.org/blogs/entry/middle-school/')
  ],
  study: [
    r('Six strategies for effective learning', 'The Learning Scientists (cognitive psychologists)', 'Free posters on retrieval practice and spacing out study time.', 'https://www.learningscientists.org/downloadable-materials'),
    r('UNC Learning Center: Tips and tools', 'University learning center', 'Guides on studying, test prep, and time management.', 'https://learningcenter.unc.edu/tips-and-tools/'),
    r('\u201cThe Art of Scheduling\u201d', 'College student (MIT blog)', 'An MIT student\u2019s system for planning a busy week.', 'https://mitadmissions.org/blogs/entry/the-art-of-scheduling/'),
    r('\u201cgallery of my notes\u201d', 'College student (MIT blog)', 'An MIT student who skipped notes in high school shows the note system they built.', 'https://mitadmissions.org/blogs/entry/gallery-of-my-notes/')
  ],
  plans: [
    r('High School and Beyond Plan', 'Washington OSPI', 'What the plan is and why it starts in middle school.', 'https://ospi.k12.wa.us/student-success/graduation/high-school-and-beyond-plan'),
    r('BSD: SchooLinks', 'Bellevue School District', 'How Bellevue students use SchooLinks for their plan.', 'https://www.bsd405.org/academics/secondary-planning-and-pathways/schoolinks'),
    r('Career Bridge', 'Washington State', 'Explore careers and the training they need.', 'https://www.careerbridge.wa.gov/'),
    r('BigFuture Career Search', 'College Board (nonprofit)', 'Search careers by what you like to do.', 'https://bigfuture.collegeboard.org/career-search'),
    r('Stanford: Plan by year', 'Stanford admissions office', 'Year-by-year steps, including college fairs and campus tours.', 'https://admission.stanford.edu/plan/by-year.html'),
    r('Washington GEAR UP timeline', 'Washington State', 'What to do in each grade from 7th to 12th.', 'https://gearup.wa.gov/students-families')
  ],
  money: [
    r('College Bound Scholarship', 'Washington Student Achievement Council', 'Who qualifies and how to check if you are enrolled.', 'https://wsac.wa.gov/college-bound'),
    r('Net price calculators', 'U.S. Department of Education', 'Estimate what a college would really cost your family.', 'https://collegecost.ed.gov/net-price'),
    r('Prepare for college: students', 'Federal Student Aid', 'The federal guide to planning and paying for college.', 'https://studentaid.gov/resources/prepare-for-college/students'),
    r('Using AI wisely for school success', 'Common Sense Media (nonprofit)', 'A family toolkit for using AI without letting it do your thinking.', 'https://www.commonsensemedia.org/using-ai-wisely-for-school-success'),
    r('Yale: AI policy', 'Yale admissions office', 'What Yale says about AI in applications.', 'https://admissions.yale.edu/ai-policy')
  ]
};
