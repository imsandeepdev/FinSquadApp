// Who is logged in on the staff's part: the user of the login (API 1), in the store like the agent's.
import { useAppSelector } from '../reduxSaga/Store';

export const useStaffUser = () => useAppSelector(s => s.auth.user);
