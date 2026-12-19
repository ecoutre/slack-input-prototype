// Seed workspace. Persisted to localStorage after first load.
const SEED = {
  me: 'evan',
  users: {
    evan:  { name: 'Evan Coutre',  color: '#4A154B' },
    maya:  { name: 'Maya Chen',    color: '#1264A3' },
    jonas: { name: 'Jonas Berg',   color: '#2EB67D' },
    priya: { name: 'Priya Nair',   color: '#E01E5A' },
    relay: { name: 'Relay AI',     color: '#7C3AED', ai: true },
  },
  channels: [
    { id: 'general',  name: 'general',  topic: 'Company-wide announcements' },
    { id: 'launch',   name: 'launch-q1', topic: 'Shipping the Q1 launch' },
    { id: 'design',   name: 'design',   topic: 'Crits, mocks, and pixels' },
    { id: 'dm-maya',  name: 'Maya Chen', dm: 'maya' },
    { id: 'dm-relay', name: 'Relay AI',  dm: 'relay' },
  ],
  messages: [
    { id: 1,  ch: 'general', user: 'maya',  t: -600, text: 'Welcome to Relay 👋 This is where the whole team hangs out.' },
    { id: 2,  ch: 'general', user: 'jonas', t: -540, text: 'Reminder: all-hands moved to Thursday at 10am.' },
    { id: 3,  ch: 'launch',  user: 'priya', t: -320, text: 'Launch checklist is up. We still need final pricing copy and the onboarding video.' },
    { id: 4,  ch: 'launch',  user: 'jonas', t: -300, text: 'Pricing copy is blocked on legal review — should hear back by Wednesday.' },
    { id: 5,  ch: 'launch',  user: 'maya',  t: -280, text: 'I can own the onboarding video. Need a decision on whether we show the AI composer in it.' },
    { id: 6,  ch: 'launch',  user: 'priya', t: -260, text: 'Decision: yes, lead with the AI composer. It is the headline feature.' },
    { id: 7,  ch: 'launch',  user: 'jonas', t: -120, text: 'Heads up: the staging deploy is failing on the billing migration. Looking into it now.' },
    { id: 8,  ch: 'launch',  user: 'maya',  t: -90,  text: '@evan can you review the launch blog post draft by Friday?' },
    { id: 9,  ch: 'launch',  user: 'priya', t: -60,  text: 'Action item: Jonas to post a root cause for the staging failure today.' },
    { id: 10, ch: 'design',  user: 'maya',  t: -200, text: 'New sidebar mocks are in Figma. Feedback welcome!' },
    { id: 11, ch: 'design',  user: 'priya', t: -180, text: 'Love the density. Can we try a version with unread counts on the right?' },
    { id: 12, ch: 'dm-maya', user: 'maya',  t: -45,  text: 'Hey! Got 10 minutes to sync on the blog post?' },
    { id: 13, ch: 'dm-relay', user: 'relay', t: -30, text: 'Hi Evan — I am Relay AI. Ask me anything about your workspace, or @mention me in any channel.' },
  ],
  replies: {
    7: [
      { id: 101, user: 'priya', t: -110, text: 'Is this blocking the launch?' },
      { id: 102, user: 'jonas', t: -100, text: 'Not yet — we have a rollback path. Will know more in an hour.' },
    ],
  },
  lastRead: { general: 2, launch: 4, design: 11, 'dm-maya': 11, 'dm-relay': 13 },
};
