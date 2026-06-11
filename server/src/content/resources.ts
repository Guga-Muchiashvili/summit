// ============================================================
// content/resources.ts — თითო დომენის სრული თვიური კურსის რესურსები:
// წიგნები, YouTube ვიდეოები/არხები, ონლაინ კურსები.
// ============================================================
import type { CourseResources } from '../types.js';

const yt = (q: string) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const gb = (q: string) => 'https://www.google.com/search?tbm=bks&q=' + encodeURIComponent(q);

export const RESOURCES: Record<string, CourseResources> = {
  philosophy: {
    books: [
      { title: 'სოფის სამყარო (Sophie\'s World)', by: 'იუსტეინ გორდერი', url: gb('Sophie\'s World Gaarder') },
      { title: 'ფიქრები (Meditations)', by: 'მარკუს ავრელიუსი', url: gb('Meditations Marcus Aurelius') },
      { title: 'ფილოსოფიის პრობლემები', by: 'ბერტრან რასელი', url: gb('Problems of Philosophy Russell') },
    ],
    videos: [
      { title: 'Crash Course Philosophy (46 ეპიზოდი)', by: 'CrashCourse', url: yt('crash course philosophy') },
      { title: 'Philosophy Tube', by: 'YouTube', url: yt('philosophy tube') },
    ],
    courses: [
      { title: 'Introduction to Philosophy', by: 'Coursera · Edinburgh', url: 'https://www.coursera.org/learn/philosophy' },
      { title: 'Wireless Philosophy (Wi-Phi)', by: 'wi-phi.com', url: 'https://www.wi-phi.com/' },
    ],
  },
  literature: {
    books: [
      { title: 'How to Read Literature Like a Professor', by: 'Thomas C. Foster', url: gb('How to Read Literature Like a Professor') },
      { title: 'ოდისეა', by: 'ჰომეროსი', url: gb('Odyssey Homer') },
      { title: 'დანაშაული და სასჯელი', by: 'დოსტოევსკი', url: gb('Crime and Punishment Dostoevsky') },
    ],
    videos: [
      { title: 'Crash Course Literature', by: 'CrashCourse', url: yt('crash course literature') },
      { title: 'The Art of the Novel', by: 'YouTube', url: yt('how to read classic literature') },
    ],
    courses: [
      { title: 'Masterpieces of World Literature', by: 'edX · Harvard', url: 'https://www.edx.org/learn/literature/harvard-university-masterpieces-of-world-literature' },
    ],
  },
  mythology: {
    books: [
      { title: 'Mythology', by: 'Edith Hamilton', url: gb('Mythology Edith Hamilton') },
      { title: 'Norse Mythology', by: 'Neil Gaiman', url: gb('Norse Mythology Neil Gaiman') },
      { title: 'The Greek Myths', by: 'Robert Graves', url: gb('Greek Myths Robert Graves') },
    ],
    videos: [
      { title: 'Crash Course Mythology', by: 'CrashCourse', url: yt('crash course mythology') },
      { title: 'GreekMythology / Mythology explained', by: 'YouTube', url: yt('greek mythology explained') },
    ],
    courses: [
      { title: 'Greek and Roman Mythology', by: 'Coursera · UPenn', url: 'https://www.coursera.org/learn/mythology' },
    ],
  },
  economics: {
    books: [
      { title: 'Naked Economics', by: 'Charles Wheelan', url: gb('Naked Economics Wheelan') },
      { title: 'Freakonomics', by: 'Levitt & Dubner', url: gb('Freakonomics') },
      { title: 'Thinking, Fast and Slow', by: 'Daniel Kahneman', url: gb('Thinking Fast and Slow') },
    ],
    videos: [
      { title: 'Crash Course Economics', by: 'CrashCourse', url: yt('crash course economics') },
      { title: 'Marginal Revolution University', by: 'MRU', url: yt('marginal revolution university microeconomics') },
    ],
    courses: [
      { title: 'Microeconomics', by: 'Khan Academy', url: 'https://www.khanacademy.org/economics-finance-domain/microeconomics' },
      { title: 'The Power of Macroeconomics', by: 'Coursera · UC Irvine', url: 'https://www.coursera.org/learn/principles-of-macroeconomics' },
    ],
  },
  business: {
    books: [
      { title: 'The Lean Startup', by: 'Eric Ries', url: gb('The Lean Startup Eric Ries') },
      { title: 'Zero to One', by: 'Peter Thiel', url: gb('Zero to One Peter Thiel') },
      { title: 'Good to Great', by: 'Jim Collins', url: gb('Good to Great Jim Collins') },
    ],
    videos: [
      { title: 'Startup School (YC)', by: 'Y Combinator', url: yt('y combinator startup school') },
      { title: 'How to Start a Startup', by: 'Stanford/YC', url: yt('how to start a startup stanford') },
    ],
    courses: [
      { title: 'Business Foundations', by: 'Coursera · Wharton', url: 'https://www.coursera.org/specializations/wharton-business-foundations' },
      { title: 'Startup School', by: 'startupschool.org', url: 'https://www.startupschool.org/' },
    ],
  },
  psychology: {
    books: [
      { title: 'Thinking, Fast and Slow', by: 'Daniel Kahneman', url: gb('Thinking Fast and Slow') },
      { title: 'The Power of Habit', by: 'Charles Duhigg', url: gb('The Power of Habit Duhigg') },
      { title: 'Influence', by: 'Robert Cialdini', url: gb('Influence Cialdini') },
    ],
    videos: [
      { title: 'Crash Course Psychology', by: 'CrashCourse', url: yt('crash course psychology') },
    ],
    courses: [
      { title: 'Introduction to Psychology', by: 'Coursera · Yale', url: 'https://www.coursera.org/learn/introduction-psychology' },
      { title: 'The Science of Well-Being', by: 'Coursera · Yale', url: 'https://www.coursera.org/learn/the-science-of-well-being' },
    ],
  },
  history: {
    books: [
      { title: 'Sapiens', by: 'Yuval Noah Harari', url: gb('Sapiens Harari') },
      { title: 'Guns, Germs, and Steel', by: 'Jared Diamond', url: gb('Guns Germs and Steel') },
      { title: 'A Little History of the World', by: 'E. H. Gombrich', url: gb('A Little History of the World Gombrich') },
    ],
    videos: [
      { title: 'Crash Course World History', by: 'CrashCourse', url: yt('crash course world history') },
    ],
    courses: [
      { title: 'World History', by: 'Khan Academy', url: 'https://www.khanacademy.org/humanities/world-history' },
    ],
  },
  'art-history': {
    books: [
      { title: 'The Story of Art', by: 'E. H. Gombrich', url: gb('The Story of Art Gombrich') },
      { title: 'Ways of Seeing', by: 'John Berger', url: gb('Ways of Seeing Berger') },
    ],
    videos: [
      { title: 'Smarthistory', by: 'YouTube', url: yt('smarthistory art history') },
      { title: 'Great Art Explained', by: 'YouTube', url: yt('great art explained') },
    ],
    courses: [
      { title: 'Smarthistory', by: 'smarthistory.org', url: 'https://smarthistory.org/' },
    ],
  },
  'music-theory': {
    books: [
      { title: 'Music Theory for Dummies', by: 'Michael Pilhofer', url: gb('Music Theory for Dummies') },
      { title: 'The Complete Musician', by: 'Steven Laitz', url: gb('The Complete Musician Laitz') },
    ],
    videos: [
      { title: 'Music Theory', by: 'Andrew Huang', url: yt('andrew huang music theory') },
      { title: '8-bit Music Theory', by: 'YouTube', url: yt('8-bit music theory') },
    ],
    courses: [
      { title: 'Fundamentals of Music Theory', by: 'Coursera · Edinburgh', url: 'https://www.coursera.org/learn/edinburgh-music-theory' },
      { title: 'musictheory.net Lessons', by: 'musictheory.net', url: 'https://www.musictheory.net/lessons' },
    ],
  },
  astronomy: {
    books: [
      { title: 'Cosmos', by: 'Carl Sagan', url: gb('Cosmos Carl Sagan') },
      { title: 'Astrophysics for People in a Hurry', by: 'Neil deGrasse Tyson', url: gb('Astrophysics for People in a Hurry') },
      { title: 'A Brief History of Time', by: 'Stephen Hawking', url: gb('A Brief History of Time') },
    ],
    videos: [
      { title: 'Crash Course Astronomy', by: 'CrashCourse', url: yt('crash course astronomy') },
      { title: 'PBS Space Time', by: 'YouTube', url: yt('pbs space time') },
    ],
    courses: [
      { title: 'Astronomy: Exploring Time and Space', by: 'Coursera · Arizona', url: 'https://www.coursera.org/learn/astro' },
    ],
  },
  physics: {
    books: [
      { title: 'Six Easy Pieces', by: 'Richard Feynman', url: gb('Six Easy Pieces Feynman') },
      { title: 'Seven Brief Lessons on Physics', by: 'Carlo Rovelli', url: gb('Seven Brief Lessons on Physics') },
    ],
    videos: [
      { title: 'MinutePhysics', by: 'YouTube', url: yt('minutephysics') },
      { title: 'Veritasium', by: 'YouTube', url: yt('veritasium physics') },
    ],
    courses: [
      { title: 'Classical Mechanics (8.01)', by: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/' },
      { title: 'Physics', by: 'Khan Academy', url: 'https://www.khanacademy.org/science/physics' },
    ],
  },
  biology: {
    books: [
      { title: 'The Selfish Gene', by: 'Richard Dawkins', url: gb('The Selfish Gene Dawkins') },
      { title: 'The Gene: An Intimate History', by: 'Siddhartha Mukherjee', url: gb('The Gene Mukherjee') },
    ],
    videos: [
      { title: 'Crash Course Biology', by: 'CrashCourse', url: yt('crash course biology') },
      { title: 'Amoeba Sisters', by: 'YouTube', url: yt('amoeba sisters') },
    ],
    courses: [
      { title: 'Biology', by: 'Khan Academy', url: 'https://www.khanacademy.org/science/biology' },
      { title: 'Introduction to Biology', by: 'edX · MIT', url: 'https://www.edx.org/learn/biology/massachusetts-institute-of-technology-introduction-to-biology-the-secret-of-life' },
    ],
  },
  cs: {
    books: [
      { title: 'Grokking Algorithms', by: 'Aditya Bhargava', url: gb('Grokking Algorithms') },
      { title: 'The Pragmatic Programmer', by: 'Hunt & Thomas', url: gb('The Pragmatic Programmer') },
    ],
    videos: [
      { title: 'CS50 Full Course', by: 'Harvard / freeCodeCamp', url: yt('cs50 full course') },
      { title: 'freeCodeCamp', by: 'YouTube', url: yt('freecodecamp programming course') },
    ],
    courses: [
      { title: 'CS50: Intro to Computer Science', by: 'edX · Harvard', url: 'https://www.edx.org/cs50' },
      { title: 'Algorithms', by: 'Coursera · Princeton', url: 'https://www.coursera.org/learn/algorithms-part1' },
    ],
  },
  ai: {
    books: [
      { title: 'AI: A Guide for Thinking Humans', by: 'Melanie Mitchell', url: gb('Artificial Intelligence Guide for Thinking Humans') },
      { title: 'AI Superpowers', by: 'Kai-Fu Lee', url: gb('AI Superpowers Kai-Fu Lee') },
    ],
    videos: [
      { title: 'Neural Networks', by: '3Blue1Brown', url: yt('3blue1brown neural networks') },
      { title: 'Two Minute Papers', by: 'YouTube', url: yt('two minute papers') },
    ],
    courses: [
      { title: 'Machine Learning', by: 'Coursera · Andrew Ng', url: 'https://www.coursera.org/specializations/machine-learning-introduction' },
      { title: 'Elements of AI', by: 'elementsofai.com', url: 'https://www.elementsofai.com/' },
    ],
  },
  finance: {
    books: [
      { title: 'The Psychology of Money', by: 'Morgan Housel', url: gb('The Psychology of Money Housel') },
      { title: 'The Richest Man in Babylon', by: 'George S. Clason', url: gb('The Richest Man in Babylon') },
      { title: 'I Will Teach You to Be Rich', by: 'Ramit Sethi', url: gb('I Will Teach You to Be Rich') },
    ],
    videos: [
      { title: 'The Plain Bagel', by: 'YouTube', url: yt('the plain bagel personal finance') },
      { title: 'Two Cents', by: 'PBS', url: yt('two cents pbs money') },
    ],
    courses: [
      { title: 'Personal Finance', by: 'Khan Academy', url: 'https://www.khanacademy.org/college-careers-more/personal-finance' },
    ],
  },
  health: {
    books: [
      { title: 'Why We Sleep', by: 'Matthew Walker', url: gb('Why We Sleep Matthew Walker') },
      { title: 'How Not to Die', by: 'Michael Greger', url: gb('How Not to Die Greger') },
    ],
    videos: [
      { title: 'Huberman Lab', by: 'Andrew Huberman', url: yt('huberman lab') },
      { title: 'Nutrition Made Simple', by: 'YouTube', url: yt('nutrition made simple') },
    ],
    courses: [
      { title: 'Stanford Introduction to Food and Health', by: 'Coursera', url: 'https://www.coursera.org/learn/food-and-health' },
    ],
  },
  politics: {
    books: [
      { title: 'The Republic', by: 'Plato', url: gb('The Republic Plato') },
      { title: 'The Prince', by: 'Machiavelli', url: gb('The Prince Machiavelli') },
    ],
    videos: [
      { title: 'Crash Course Government & Politics', by: 'CrashCourse', url: yt('crash course government and politics') },
    ],
    courses: [
      { title: 'Moral Foundations of Politics', by: 'Coursera · Yale', url: 'https://www.coursera.org/learn/moral-politics' },
    ],
  },
  rhetoric: {
    books: [
      { title: 'Thank You for Arguing', by: 'Jay Heinrichs', url: gb('Thank You for Arguing Heinrichs') },
      { title: 'Influence', by: 'Robert Cialdini', url: gb('Influence Cialdini') },
    ],
    videos: [
      { title: 'Public Speaking', by: 'TED-Ed / Talks at Google', url: yt('public speaking tips ted') },
    ],
    courses: [
      { title: 'Rhetoric: Persuasive Writing & Public Speaking', by: 'edX · Harvard', url: 'https://www.edx.org/learn/rhetoric/harvard-university-rhetoric-the-art-of-persuasive-writing-and-public-speaking' },
    ],
  },
  geography: {
    books: [
      { title: 'Prisoners of Geography', by: 'Tim Marshall', url: gb('Prisoners of Geography Tim Marshall') },
      { title: 'Why Geography Matters', by: 'Harm de Blij', url: gb('Why Geography Matters de Blij') },
    ],
    videos: [
      { title: 'Crash Course Geography', by: 'CrashCourse', url: yt('crash course geography') },
      { title: 'Geography Now', by: 'YouTube', url: yt('geography now') },
    ],
    courses: [
      { title: 'Khan Academy — Geography', by: 'Khan Academy', url: 'https://www.khanacademy.org/' },
    ],
  },
  neuroscience: {
    books: [
      { title: 'Behave', by: 'Robert Sapolsky', url: gb('Behave Sapolsky') },
      { title: 'The Brain That Changes Itself', by: 'Norman Doidge', url: gb('The Brain That Changes Itself Doidge') },
    ],
    videos: [
      { title: 'Human Behavioral Biology (Stanford)', by: 'Robert Sapolsky', url: yt('sapolsky human behavioral biology stanford') },
      { title: 'Neuro Transmissions', by: 'YouTube', url: yt('neuro transmissions neuroscience') },
    ],
    courses: [
      { title: 'Medical Neuroscience', by: 'Coursera · Duke', url: 'https://www.coursera.org/learn/medical-neuroscience' },
    ],
  },
};

export function resourcesFor(domainId: string): CourseResources {
  return RESOURCES[domainId] ?? { books: [], videos: [], courses: [] };
}
