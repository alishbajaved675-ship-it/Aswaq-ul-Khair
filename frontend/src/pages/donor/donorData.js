import { BookOpen, Gift, GraduationCap, HandHeart, Heart, MoonStar } from 'lucide-react';

export const givingPrograms = {
  zakat: {
    name: 'Zakat', icon: MoonStar, tone: 'emerald', eligibility: 'Zakat-eligible needs only',
    short: 'Fulfil your annual obligation with clarity.',
    description: 'Direct your Zakat toward verified eligible students and families requiring fees, food, clothing or essential welfare support.',
    guidance: 'The madrassah administration verifies eligibility before publishing a need. Your pledge is tracked until it is received and allocated.',
  },
  sadaqah: {
    name: 'Sadaqah', icon: Heart, tone: 'rose', eligibility: 'Voluntary giving',
    short: 'Give freely wherever help is most needed.',
    description: 'Support student welfare, meals, books, uniforms, hostel requirements and other approved needs at any time.',
    guidance: 'Sadaqah is flexible voluntary charity and may support any active approved welfare or institutional need.',
  },
  fitrana: {
    name: 'Fitrana', icon: Gift, tone: 'amber', eligibility: 'Ramadan distribution',
    short: 'Record timely support before Eid al-Fitr.',
    description: 'Provide Fitrana for eligible students and local families through transparent, timely distribution.',
    guidance: 'Confirm the selected need is intended for Fitrana distribution and submit your pledge early enough for timely delivery.',
  },
  education: {
    name: 'Education Support', icon: GraduationCap, tone: 'blue', eligibility: 'Fees, books and learning',
    short: 'Help a student continue learning with dignity.',
    description: 'Fund tuition assistance, books, stationery, uniforms, Hifz resources and classroom learning materials.',
    guidance: 'Education gifts are recorded separately so your support and the selected student-learning need remain transparent.',
  },
  general: {
    name: 'General Donation', icon: HandHeart, tone: 'teal', eligibility: 'Most-needed support',
    short: 'Let the madrassah direct help to the priority need.',
    description: 'Give without restriction toward the most urgent approved madrassah or student-welfare requirement.',
    guidance: 'Your contribution remains linked to the need you select and visible in your personal giving history.',
  },
};

export const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

const hijriFormatter = new Intl.DateTimeFormat('en-PK-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' });
const hijriParts = (value) => Object.fromEntries(hijriFormatter.formatToParts(new Date(value)).filter((part) => ['day', 'month', 'year'].includes(part.type)).map((part) => [part.type, part.value]));

export function islamicDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not available';
  return hijriFormatter.format(new Date(value));
}

export function nextIslamicAnniversary(value) {
  const paidDate = new Date(value);
  if (!value || Number.isNaN(paidDate.getTime())) return null;
  const original = hijriParts(paidDate);
  const targetYear = Number(original.year) + 1;
  for (let offset = 340; offset <= 370; offset += 1) {
    const candidate = new Date(paidDate);
    candidate.setDate(candidate.getDate() + offset);
    const parts = hijriParts(candidate);
    if (parts.day === original.day && parts.month === original.month && Number(parts.year) === targetYear) return candidate;
  }
  const fallback = new Date(paidDate);
  fallback.setDate(fallback.getDate() + 354);
  return fallback;
}

export const displayDate = (value) => value ? new Date(value).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not available';

export function zakatSummary(donations, profile) {
  const zakat = donations.filter((item) => item.donationKind === 'Zakat' && item.status !== 'Cancelled');
  const paid = zakat.filter((item) => ['Received', 'Delivered'].includes(item.status)).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pledged = zakat.filter((item) => item.status === 'Pledged').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const due = Number(profile?.calculatedDue || 0);
  return { due, paid, pledged, remaining: Math.max(0, due - paid - pledged), committed: paid + pledged };
}

export const needIcon = (type = '') => {
  const value = type.toLowerCase();
  if (value.includes('book') || value.includes('education') || value.includes('fee')) return BookOpen;
  if (value.includes('food') || value.includes('ration') || value.includes('meal')) return Gift;
  return HandHeart;
};
