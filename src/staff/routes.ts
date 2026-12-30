import React from 'react';

/**
 * Screens of the management roles (Branch Manager, Credit Manager, ...), the same shape as the agent's list in `src/agent/routes.ts`.
 * The navigator already reads this list: put a screen in `src/staff/screens/<Name>` and add its line here. Empty until those
 * flows are built. What both roles use (components, theme, utils, Login / Register / Splash) lives in `src/common`.
 */
export const STAFF_SCREENS: { name: string; component: React.ComponentType<any> }[] = [];
