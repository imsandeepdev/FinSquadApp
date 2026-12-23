/** Collection: 59 loans to collect from, 60 loan account, 61 payment. Cash: 64 in hand, 65 deposit. Files (62, 63, 66) open with utils/openFile. */
import { collectionApi } from './collectionApi';
import { cashApi } from './cashApi';

export const collectApi = { ...collectionApi, ...cashApi };
