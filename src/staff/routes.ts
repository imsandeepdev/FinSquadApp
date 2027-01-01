import React from 'react';
import { staffRoute } from './nav';
import StaffHome from './screens/Home';
import { Approvals, AutopayToday, Collection, Deposit, GroupTest, HoldTest, LoanFile, PayoutFile, Phones, StaffKycFile } from './screens/Approvals';
import BusinessPage from './screens/Business';
import Cash from './screens/Cash';
import { Collections, Members } from './screens/Collections';
import Files from './screens/Files';
import { Lead, LeadEdit, LeadList, Leads } from './screens/Leads';
import { Account, Audit, Menu, NewsPage, Products } from './screens/Menu';
import Payouts from './screens/Payouts';
import { Applications, Credit, Departments, Groups, LeaveCover, Meetings, SetupList, StaffKycs } from './screens/Registers';
import { Person, Team } from './screens/Team';

/**
 * The screens of the branch's staff by key. The keys of the menu (API 94) are the server's own: approvals, branchPayouts, leads,
 * collections, branchCash, autopayToday, files, products, business, team, phones, audit, staffKycs, meetings, applications, credit,
 * groups, departments, leaveCover. A line with `list: true` opens the one `list` screen (169). Which of them a person sees is the
 * server's menu, never the name of a role. customers, centers, payouts, overdue and runningLoans are the agent's screens (`AGENT_SCREEN` in nav.ts).
 * The same key opens a screen over the others (`staffRoute`) or, for a person who has it there, as a bottom tab (`StaffTabs`).
 */
export const STAFF_BY_KEY: Record<string, React.ComponentType<any>> = {
  home: StaffHome, more: Menu, account: Account, news: NewsPage,
  approvals: Approvals, loan: LoanFile, grt: GroupTest, grtHold: HoldTest, payout: PayoutFile, collection: Collection, deposit: Deposit, autopayToday: AutopayToday,
  phones: Phones, staffKyc: StaffKycFile,
  collections: Collections, members: Members, branchCash: Cash, branchPayouts: Payouts,
  files: Files, products: Products, business: BusinessPage, team: Team, person: Person, audit: Audit,
  leads: Leads, leadList: LeadList, lead: Lead, leadEdit: LeadEdit,
  applications: Applications, credit: Credit, groups: Groups, meetings: Meetings, departments: Departments, staffKycs: StaffKycs, leaveCover: LeaveCover, list: SetupList,
};

/** The same shape as the agent's list in `src/agent/routes.ts`: the navigator reads both. */
export const STAFF_SCREENS: { name: string; component: React.ComponentType<any> }[] = Object.entries(STAFF_BY_KEY).map(([key, component]) => ({ name: staffRoute(key), component }));
