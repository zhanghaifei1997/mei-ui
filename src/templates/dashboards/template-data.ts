/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * What the dashboard templates share: a few record shapes, their demo data,
 * and the cells that draw them. Demo figures are the templates' own.
 */
import type { Component } from 'vue';
import { RiCommunityLine, RiHome5Line, RiMegaphoneLine, RiMoneyDollarCircleLine, RiStethoscopeLine, RiTeamLine, RiTerminalLine, RiUserHeartLine } from '@/icons/generated/index';

/* -------------------------------------------------------------- people */

export interface TemplatePerson {
  id: string;
  name: string;
  role: string;
  /** When they joined: a date or a timestamp. Read as 2天前, and as the date once it is more than a week back. */
  joined?: string;
  team?: string;
  email?: string;
  /** A photo; the initials stand in without one. */
  avatar?: string;
}

/** The first letters of the first two words: "Ming Li" reads "ML"; a name written as one word, "王海", reads "王". */
export const templateInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

const person = (id: string, name: string, role: string, joined: string, team: string, email: string): TemplatePerson => ({ id, name, role, joined, team, email });

/** A moment `days` before now, as an ISO string: when the demo's hires joined. */
const joinedDaysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** A demo company's newest colleagues. */
export const TEMPLATE_HIRES: TemplatePerson[] = [
  person('p1', '林可欣', '品牌设计师', joinedDaysAgo(0.25), '设计部', 'lena.vogel@example.com'),
  person('p2', '王浩然', '后端工程师', joinedDaysAgo(2), '平台部', 'omar.haddad@example.com'),
  person('p3', '张若楠', '数据分析师', joinedDaysAgo(5), '数据部', 'priya.nair@example.com'),
  person('p4', '周子昂', '客户经理', joinedDaysAgo(6), '销售部', 'tomas.reis@example.com'),
  person('p5', '陈静怡', '产品经理', joinedDaysAgo(7), '产品部', 'aiko.tanaka@example.com'),
  person('p6', '刘志强', '测试工程师', joinedDaysAgo(14), '质量部', 'samir.khan@example.com'),
];

/** A demo staff list, for the employee tables. */
export const TEMPLATE_STAFF: TemplatePerson[] = [
  person('s1', '赵文博', '工程负责人', joinedDaysAgo(1095), '平台部', 'ingrid.solberg@example.com'),
  person('s2', '孙悦', '前端工程师', joinedDaysAgo(730), '产品部', 'mateo.alvarez@example.com'),
  person('s3', '吴俊杰', '站点可靠性工程师', joinedDaysAgo(365), '平台部', 'chidi.okonkwo@example.com'),
  person('s4', '郑晓雯', '安全分析师', joinedDaysAgo(240), '安全部', 'fatima.zahra@example.com'),
  person('s5', '冯天宇', '数据工程师', joinedDaysAgo(365), '数据部', 'nikolai.petrov@example.com'),
  person('s6', '何佳怡', '人事伙伴', joinedDaysAgo(120), '人事部', 'hana.kovac@example.com'),
  person('s7', '许文轩', '技术支持工程师', joinedDaysAgo(210), '客服部', 'lucas.meyer@example.com'),
  person('s8', '吕思远', '技术文档工程师', joinedDaysAgo(150), '文档部', 'grace.osei@example.com'),
];

/* ---------------------------------------------------------------- nav */

export interface TemplateNavRow {
  key: string;
  label: string;
  icon: Component;
}

/** The dashboard templates' screens, in navigation order. A host gives each its own address. */
export const TEMPLATE_SCREENS: TemplateNavRow[] = [
  { key: 'home', label: '首页', icon: RiHome5Line },
  { key: 'project-board', label: '项目看板', icon: RiCommunityLine },
  { key: 'marketing', label: '营销', icon: RiMegaphoneLine },
  { key: 'finance', label: '财务', icon: RiMoneyDollarCircleLine },
  { key: 'medical', label: '医疗', icon: RiStethoscopeLine },
  { key: 'hr', label: '人事', icon: RiTeamLine },
  { key: 'ai-chat', label: 'AI 对话', icon: RiTerminalLine },
  { key: 'profile', label: '个人资料', icon: RiUserHeartLine },
];
