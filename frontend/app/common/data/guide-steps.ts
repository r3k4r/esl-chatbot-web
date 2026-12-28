import type { GuideLang, GuideStep } from '~/common/types/guide-types'
import type { UserRole } from '~/common/types/user-permissions'

// The dashboard guide, one tour per role (students can read theirs in Kurdish: `ku`): what each part of the dashboard is, what each menu item
// opens, then search, notifications and the account menu. Targets are `data-guide="…"` attributes
// on the elements (dashboard sections, sidebar items `nav-<id>`, header `search`/`bell`/`account`,
// the phone menu button `menu`). Steps whose element isn't on screen are skipped.

const END: GuideStep[] = [
  { target: 'search', title: 'Search', text: 'Find people, classes, words and chats. Press Ctrl + K from anywhere.', ku: { title: 'گەڕان', text: 'بەدوای کەس، پۆل، وشە و گفتوگۆکاندا بگەڕێ. لە هەر شوێنێکەوە Ctrl + K دابگرە.' }, side: 'bottom' },
  { target: 'bell', title: 'Notifications', text: 'New tasks, comments, words from a teacher and plan news land here.', ku: { title: 'ئاگادارکردنەوەکان', text: 'ئەرکی نوێ، لێدوان، وشەکانی مامۆستاکەت و هەواڵی پلانەکەت لێرە دەردەکەون.' }, side: 'bottom' },
  { target: 'account', title: 'Your account', text: 'Your profile, settings and sign out. You can take this tour again from here at any time.', ku: { title: 'هەژمارەکەت', text: 'پرۆفایل، ڕێکخستنەکان و چوونەدەرەوە. هەر کاتێک بتەوێت، دەتوانیت لێرەوە ئەم گەشتە دووبارە بکەیتەوە.' }, side: 'bottom' },
]

export const GUIDE_STEPS: Record<UserRole, GuideStep[]> = {
  STUDENT: [
    { title: 'Welcome to Tutelage AI', text: 'A one-minute tour of your dashboard. Use Next, or press Esc to skip.', ku: { title: 'بەخێربێیت بۆ Tutelage AI', text: 'گەشتێکی یەک خولەکی بە داشبۆردەکەتدا. «دواتر» دابگرە بۆ بەردەوامبوون، یان Esc بۆ تێپەڕاندن.' } },
    { target: 'student-hero', title: 'Today', text: 'Your goal for today and the one thing to do next. The orange button takes you straight there.', ku: { title: 'ئەمڕۆ', text: 'ئامانجی ئەمڕۆت و هەنگاوی داهاتووت. دوگمە پرتەقاڵییەکە ڕاستەوخۆ دەتباتە ئەوێ.' }, side: 'bottom' },
    { target: 'student-stats', title: 'Your numbers', text: 'Words mastered, practice this week, your speaking score and your level.', ku: { title: 'ژمارەکانت', text: 'ئەو وشانەی بە تەواوی فێریان بوویت، ڕاهێنانی ئەم هەفتەیە، نمرەی قسەکردن و ئاستەکەت.' }, side: 'top' },
    { target: 'student-skills', title: 'Your skills', text: 'Grammar, vocabulary, fluency and speaking, worked out from your latest messages.', ku: { title: 'شارەزاییەکانت', text: 'ڕێزمان، وشە، ڕەوانی و قسەکردن، بەپێی دوایین نامەکانت.' }, side: 'right' },
    { target: 'nav-chat', nav: true, title: 'AI Chat', text: 'Talk with your AI tutor by typing or with voice messages. It remembers you and corrects you gently.', ku: { text: 'بە نووسین یان بە نامەی دەنگی لەگەڵ مامۆستای AI گفتوگۆ بکە. لەبیری دەمێنیت و بە نەرمی هەڵەکانت ڕاست دەکاتەوە.' }, side: 'right' },
    { target: 'nav-voice', nav: true, title: 'Voice Lab', text: 'A live voice call with the tutor. Choose an American or British voice.', ku: { text: 'پەیوەندییەکی دەنگیی ڕاستەوخۆ لەگەڵ مامۆستای AI. دەنگی ئەمریکی یان بەریتانی هەڵبژێرە.' }, side: 'right' },
    { target: 'nav-vocab', nav: true, title: 'Vocabulary', text: 'Words from your teacher and the AI tutor, as flashcards. The number shows how many are due today.', ku: { text: 'وشەکانی مامۆستاکەت و مامۆستای AI، وەک کارتی وشە. ژمارەکە نیشان دەدات ئەمڕۆ چەند وشەت بۆ پێداچوونەوە هەیە.' }, side: 'right' },
    { target: 'nav-goals', nav: true, title: 'Goals', text: 'Your targets, and the ones your teacher sets for you.', ku: { text: 'ئامانجەکانی خۆت و ئەوانەی مامۆستاکەت بۆت دادەنێت.' }, side: 'right' },
    { target: 'nav-classes', nav: true, title: 'Classes', text: 'Join your teacher’s class with a code to get tasks, announcements and word lists.', ku: { text: 'بە کۆدێک بچۆ ناو پۆلی مامۆستاکەت، بۆ وەرگرتنی ئەرک، ئاگاداری و لیستی وشەکان.' }, side: 'right' },
    ...END,
  ],
  TUTOR: [
    { title: 'Welcome to Tutelage AI', text: 'A one-minute tour of your teacher dashboard. Use Next, or press Esc to skip.' },
    { target: 'tutor-figures', title: 'Your week at a glance', text: 'Your students, who practised this week, work to review and missing work.', side: 'bottom' },
    { target: 'tutor-needs', title: 'Needs you', text: 'Hand-ins waiting for feedback, deadlines this week, goals to check, and students worth a nudge.', side: 'bottom' },
    { target: 'tutor-classes', title: 'Your classes', text: 'How each class is doing. Open one to manage it.', side: 'top' },
    { target: 'nav-classes', nav: true, title: 'Classes', text: 'Create a class and share its code. Inside: tasks, announcements, word lists and each student’s progress.', side: 'right' },
    ...END,
  ],
  ADMIN: [
    { title: 'Welcome to Tutelage AI', text: 'A one-minute tour of the admin dashboard. Use Next, or press Esc to skip.' },
    { target: 'admin-figures', title: 'This week at a glance', text: 'New sign-ups, active learners, AI messages and paying users, each against last week.', side: 'bottom' },
    { target: 'admin-trend', title: 'Last 30 days', text: 'Active learners, AI messages and accounts, day by day. Hover a day for its number.', side: 'bottom' },
    { target: 'admin-followups', title: 'Follow up', text: 'Plans ending in the next 7 days and accounts that need attention.', side: 'top' },
    { target: 'admin-people', title: 'People', text: 'The newest accounts, and beside them who went quiet. Every name opens their page.', side: 'top' },
    { target: 'nav-users', nav: true, title: 'Users', text: 'Every account: change roles, give or cancel plans, block or unblock.', side: 'right' },
    { target: 'nav-learning', nav: true, title: 'Learning', text: 'Every class with its teacher, the most active students, skills, levels and common mistakes.', side: 'right' },
    { target: 'nav-revenue', nav: true, title: 'Revenue', text: 'The funnel from sign-up to paying, plans and money, and how much the AI is used.', side: 'right' },
    { target: 'nav-classes', nav: true, title: 'Classes', text: 'Every class in the institute, with its teachers and its code.', side: 'right' },
    ...END,
  ],
}

/** The guide's own words, around the steps. */
export const GUIDE_LABELS: Record<GuideLang, { name: string; next: string; back: string; done: string; close: string; progress: string; menu: string; openMenu: (names: string[]) => string }> = {
  en: {
    name: 'English', next: 'Next', back: 'Back', done: 'Done', close: 'Close', progress: '{{current}} of {{total}}', menu: 'Menu',
    openMenu: (names) => `Open the menu for ${joinNames(names, ', ', ' and ')}.`,
  },
  ku: {
    name: 'کوردی', next: 'دواتر', back: 'گەڕانەوە', done: 'تەواو', close: 'داخستن', progress: '{{current}} لە {{total}}', menu: 'لیستە',
    openMenu: (names) => `لیستەکە بکەرەوە بۆ ${joinNames(names, '، ', ' و ')}.`,
  },
}

function joinNames(names: string[], comma: string, and: string) {
  return names.length > 1 ? `${names.slice(0, -1).join(comma)}${and}${names.at(-1)}` : names[0]
}

/** The element the guide waits for before starting (the role's dashboard has loaded). */
export const GUIDE_READY: Record<UserRole, string> = {
  STUDENT: 'student-hero',
  TUTOR: 'tutor-figures',
  ADMIN: 'admin-figures',
}
