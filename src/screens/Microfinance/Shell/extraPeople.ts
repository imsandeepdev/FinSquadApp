import { Person } from '../mock';

/**
 * Extra members so the Shell lists reach the counts in the mockups
 * (13 applications, 5 KYC pending). mock.ts only carries the demo story.
 */
export const EXTRA_PEOPLE: Record<string, Person> = {
  radha: { id: 'CUS-1075', appId: 'APP-1076', name: 'Radha Kumari', mobile: '9455102216', amount: 25000, group: 'Sita JLG-1', center: 'SRI-C03' },
  munni: { id: 'CUS-1076', appId: 'APP-1077', name: 'Munni Devi', mobile: '9838720415', amount: 20000, group: 'Sita JLG-1', center: 'SRI-C03' },
  phool: { id: 'CUS-1077', appId: 'APP-1078', name: 'Phoolmati Devi', mobile: '9452610378', amount: 30000, group: 'Sita JLG-1', center: 'SRI-C03' },
  sarita: { id: 'CUS-1078', name: 'Sarita Pal', mobile: '9721048836' },
  kavita: { id: 'CUS-1079', name: 'Kavita Rawat', mobile: '9936407712' },
  guddi: { id: 'CUS-1080', name: 'Guddi Devi', mobile: '9598213340' },
  rani: { id: 'CUS-0975', name: 'Rani Devi', mobile: '9415207733', amount: 30000, group: 'Ganga JLG-4', center: 'BTP-C01', score: 764 },
  asha: { id: 'CUS-0991', name: 'Asha Yadav', mobile: '9628102290', amount: 40000, group: 'Laxmi JLG-1', center: 'RMP-C04', score: 781 },
};
