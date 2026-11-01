export const LIVENESS = ['Face found', 'Blinked', 'Turned head'];

/** pass at 80+ (spec S75) */
export const MATCH = { score: 96, pass: 80 };

export const CAPTURE = { time: '10:24', accuracy: '±9 m' };

/** Gap between the liveness checks ticking in. */
export const CHECK_MS = 500;
