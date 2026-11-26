export const roleProcesses = [
  {
    number: '01',
    title: 'For buyers',
    steps: [
      'Register an account',
      'Explore approved listings',
      'Compare up to four homes',
      'Chat, agree, and create a contract',
    ],
  },
  {
    number: '02',
    title: 'For companies',
    steps: [
      'Register the company',
      'Submit details for verification',
      'Publish listings for review',
      'Manage agents, chats, and contracts',
    ],
  },
  {
    number: '03',
    title: 'For agents',
    steps: [
      'Register through a company',
      'Complete identity verification',
      'Manage assigned listings',
      'Chat, contract, and log simulated payment',
    ],
  },
];

export const statuses = [
  {
    title: 'Pending',
    description: 'Still being reviewed.',
    indicator: 'bg-warning',
  },
  {
    title: 'Approved',
    description: 'Verified and ready to use.',
    indicator: 'bg-success',
  },
  {
    title: 'Rejected',
    description: 'Needs correction or does not meet requirements.',
    indicator: 'bg-error',
  },
];
