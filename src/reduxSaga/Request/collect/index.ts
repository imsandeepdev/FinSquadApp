/**
 * Collection: 59 loans to collect from, 60 loan account, 61 payment. Cash: 64 in hand, 65 deposit. Pay-off: 67, 68.
 * Center meetings: 69 to 72. Follow-up: 73. Repeat loan: 75, 76. Files (62, 63, 66) open with utils/openFile.
 */
import { collectionApi } from './collectionApi';
import { cashApi } from './cashApi';
import { payoffApi } from './payoffApi';
import { meetingApi } from './meetingApi';
import { followupApi } from './followupApi';

export const collectApi = { ...collectionApi, ...cashApi, ...payoffApi, ...meetingApi, ...followupApi };
