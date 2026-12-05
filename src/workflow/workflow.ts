export type MainNavTab = 'HOME' | 'LEARN' | 'SCHEDULE' | 'RECOVERY_WIZARD' | 'COURSE_DETAIL' | 'DEFENSE' | 'KNOWLEDGE' | 'LAB';

export type WorkflowEvent =
  | { type: 'GO_HOME' }
  | { type: 'GO_LEARN' }
  | { type: 'GO_DEFENSE' }
  | { type: 'GO_KNOWLEDGE' }
  | { type: 'GO_LAB' }
  | { type: 'GO_SCHEDULE' }
  | { type: 'GO_RECOVERY' }
  | { type: 'OPEN_COURSE' }
  | { type: 'BACK_TO_LIBRARY' };

export const WORKFLOW_NAV_ITEMS: Array<{
  id: Extract<MainNavTab, 'HOME' | 'LEARN' | 'SCHEDULE' | 'DEFENSE' | 'KNOWLEDGE' | 'LAB'>;
  label: string;
}> = [
  { id: 'HOME', label: 'Today' },
  { id: 'LEARN', label: 'Courses' },
  { id: 'SCHEDULE', label: 'Schedule' },
  { id: 'KNOWLEDGE', label: 'Knowledge Hub' },
  { id: 'DEFENSE', label: 'Defense Lab' },
  { id: 'LAB', label: 'Lab' },
];

export function transitionWorkflow(current: MainNavTab, event: WorkflowEvent): MainNavTab {
  switch (event.type) {
    case 'GO_HOME':
      return 'HOME';
    case 'GO_LEARN':
      return 'LEARN';
    case 'GO_SCHEDULE':
      return 'SCHEDULE';
    case 'GO_KNOWLEDGE':
      return 'KNOWLEDGE';
    case 'GO_DEFENSE':
      return 'DEFENSE';
    case 'GO_LAB':
      return 'LAB';
    case 'GO_RECOVERY':
      return 'RECOVERY_WIZARD';
    case 'OPEN_COURSE':
      return 'COURSE_DETAIL';
    case 'BACK_TO_LIBRARY':
      return 'LEARN';
    default:
      return current;
  }
}

export function isNavItemActive(activeTab: MainNavTab, item: MainNavTab): boolean {
  if (item === 'LEARN') return activeTab === 'LEARN' || activeTab === 'COURSE_DETAIL';
  return activeTab === item;
}
