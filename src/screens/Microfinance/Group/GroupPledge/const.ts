import { GroupKey } from '../const';

export const LANGUAGES = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
];

export const PLEDGE_POINTS = [
  'Attend every center meeting',
  'Repay every installment on time',
  'Support each other; if one can’t pay, the group helps',
  'Pay money only against a LoanSetu receipt',
];

export const PLEDGE_TAGS = ['jlg-pledge-v1', 'Legal text: placeholder'];

/** Who has already signed, and when (the officer collects Geeta's signature now). */
export const SIGNED_AT: Record<string, string> = {
  'Sunita Devi': '27 Oct, 11:02',
  'Kamla Yadav': '27 Oct, 11:04',
  'Rekha Bind': '27 Oct, 11:05',
  'Pushpa Maurya': '27 Oct, 11:07',
};

/** Durga JLG-3 is still in training: nobody has signed yet. */
export const SIGNED_BY_GROUP: Record<GroupKey, Record<string, string>> = { laxmi: SIGNED_AT, durga: {} };

export const SIGNED_NOW = '27 Oct, 11:09';
