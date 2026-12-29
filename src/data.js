export const DEFAULT_DOCK = [
  { id: 'explorer', type: 'app', label: 'Explorer', path: 'explorer.exe', icon: 'folder', color: 'amber' },
  { id: 'browser', type: 'app', label: 'Chrome', path: 'chrome.exe', icon: 'chrome', color: 'sky' },
  {
    id: 'coding',
    type: 'folder',
    label: 'Coding',
    items: [
      { id: 'vscode', type: 'app', label: 'VS Code', path: 'code.exe', icon: 'code', color: 'blue' },
      { id: 'terminal', type: 'app', label: 'Terminal', path: 'wt.exe', icon: 'terminal', color: 'slate' },
    ],
  },
  {
    id: 'games',
    type: 'folder',
    label: 'Games',
    items: [
      { id: 'steam', type: 'app', label: 'Steam', path: 'steam.exe', icon: 'steam', color: 'navy' },
      { id: 'discord', type: 'app', label: 'Discord', path: 'Discord.exe', icon: 'discord', color: 'indigo' },
    ],
  },
  {
    id: 'tools',
    type: 'folder',
    label: 'Tools',
    items: [
      { id: 'spotify', type: 'app', label: 'Spotify', path: 'Spotify.exe', icon: 'spotify', color: 'emerald' },
      { id: 'discord_tool', type: 'app', label: 'Discord', path: 'Discord.exe', icon: 'discord', color: 'indigo' },
    ],
  },
];

export const APP_COLOR_PRESETS = [
  { id: 'blue', label: 'Blue', css: 'linear-gradient(155deg, #2FA1F7 0%, #0E63B8 100%)' },
  { id: 'sky', label: 'Sky', css: 'linear-gradient(155deg, #35C5FF 0%, #0E84E3 100%)' },
  { id: 'amber', label: 'Amber', css: 'linear-gradient(155deg, #FFD24C 0%, #F4A818 100%)' },
  { id: 'pink', label: 'Pink', css: 'linear-gradient(155deg, #FF94B2 0%, #E8527B 100%)' },
  { id: 'indigo', label: 'Indigo', css: 'linear-gradient(155deg, #7483FF 0%, #4E58E2 100%)' },
  { id: 'emerald', label: 'Green', css: 'linear-gradient(155deg, #34D399 0%, #059669 100%)' },
  { id: 'slate', label: 'Dark', css: 'linear-gradient(155deg, #3B4961 0%, #1B2536 100%)' },
  { id: 'navy', label: 'Navy', css: 'linear-gradient(155deg, #2B4B75 0%, #122138 100%)' },
];

export const APP_ICON_PRESETS = [
  { id: 'app', label: 'App' },
  { id: 'code', label: 'Code' },
  { id: 'terminal', label: 'Term' },
  { id: 'folder', label: 'Dir' },
  { id: 'globe', label: 'Web' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'steam', label: 'Game' },
  { id: 'discord', label: 'Chat' },
  { id: 'music', label: 'Audio' },
];

export const AUDIO_DEVICES = [
  { id: 'speakers', name: 'Speakers (Realtek Audio)', kind: 'Default' },
  { id: 'headset', name: 'Headset (USB Audio)', kind: 'Gaming' },
  { id: 'bt', name: 'Bluetooth Audio', kind: 'Wireless' },
];

export const MOCK_PROCESSES = [
  { name: 'ba-lobby.exe', desc: 'Hoshino Live2D Shell', cpu: 3.2, ram: 88 },
  { name: 'Code.exe', desc: 'Visual Studio Code', cpu: 4.8, ram: 642 },
  { name: 'chrome.exe', desc: 'Google Chrome', cpu: 6.1, ram: 1240 },
  { name: 'Spotify.exe', desc: 'Spotify Music', cpu: 1.4, ram: 318 },
  { name: 'Discord.exe', desc: 'Discord Client', cpu: 2.3, ram: 412 },
  { name: 'explorer.exe', desc: 'Windows Explorer', cpu: 0.9, ram: 145 },
];

export const QUICK_TILES = [
  { id: 'wifi', label: 'Wi-Fi', subOn: 'Connected', subOff: 'Off' },
  { id: 'bluetooth', label: 'Bluetooth', subOn: 'On', subOff: 'Off' },
  { id: 'airplane', label: 'Airplane mode', subOn: 'On', subOff: 'Off' },
  { id: 'accessibility', label: 'Accessibility', subOn: 'Open', subOff: 'Settings' },
  { id: 'captions', label: 'Live captions', subOn: 'Active', subOff: 'Off' },
  { id: 'nightlight', label: 'Night light', subOn: 'Warm', subOff: 'Off' },
];

export const TRAY_APPS = [
  { id: 'antigravity', name: 'Antigravity', status: 'Running' },
  { id: 'discord', name: 'Discord', status: 'Unread messages', unread: true },
  { id: 'spotify', name: 'Spotify', status: 'Playing' },
  { id: 'nvidia', name: 'NVIDIA', status: 'Tray active' },
  { id: 'security', name: 'Windows Security', status: 'Attention needed', warn: true },
];

export const QUICK_TILES_P2 = [
  { id: 'hotspot', label: 'Mobile hotspot', subOn: 'On', subOff: 'Off' },
  { id: 'nearby', label: 'Nearby sharing', subOn: 'Everyone', subOff: 'Off' },
  { id: 'cast', label: 'Cast', subOn: 'Connect', subOff: 'Connect' },
  { id: 'project', label: 'Project', subOn: 'PC only', subOff: 'PC only' },
  { id: 'power', label: 'Power & battery', subOn: 'Balanced', subOff: 'Balanced' },
];

export const START_PINNED_APPS = [
  { id: 'browser', label: 'Chrome', path: 'chrome.exe', icon: 'chrome', color: 'sky' },
  { id: 'explorer', label: 'Explorer', path: 'explorer.exe', icon: 'folder', color: 'amber' },
  { id: 'vscode', label: 'VS Code', path: 'code.exe', icon: 'code', color: 'blue' },
  { id: 'discord', label: 'Discord', path: 'Discord.exe', icon: 'discord', color: 'indigo' },
  { id: 'spotify', label: 'Spotify', path: 'Spotify.exe', icon: 'spotify', color: 'emerald' },
  { id: 'steam', label: 'Steam', path: 'steam.exe', icon: 'steam', color: 'navy' },
  { id: 'settings', label: 'Settings', path: 'ms-settings:', icon: 'settings', color: 'slate' },
  { id: 'snip', label: 'Snipping Tool', path: 'SnippingTool.exe', icon: 'snip', color: 'pink' },
];

export const START_RECENT_SEARCHES = [
  { id: 'settings', label: 'Settings', kind: 'System', time: '32m ago', path: 'ms-settings:', icon: 'settings', color: 'slate' },
  { id: 'notepad', label: 'Notepad', kind: 'App', time: '2h ago', path: 'notepad.exe', icon: 'app', color: 'sky' },
  { id: 'spotify', label: 'Spotify', kind: 'App', time: '1d ago', path: 'Spotify.exe', icon: 'spotify', color: 'emerald' },
  { id: 'vscode', label: 'VS Code', kind: 'App', time: '2d ago', path: 'code.exe', icon: 'code', color: 'blue' },
  { id: 'discord', label: 'Discord', kind: 'App', time: '3d ago', path: 'Discord.exe', icon: 'discord', color: 'indigo' },
  { id: 'terminal', label: 'Terminal', kind: 'App', time: '4d ago', path: 'wt.exe', icon: 'terminal', color: 'slate' },
  { id: 'calc', label: 'Calculator', kind: 'System', time: '6d ago', path: 'calc.exe', icon: 'app', color: 'amber' },
  { id: 'steam', label: 'Steam', kind: 'App', time: '10d ago', path: 'steam.exe', icon: 'steam', color: 'navy' },
];

export const DEFAULT_RUNNING_APPS = [
  { id: 'discord', label: 'Discord', path: 'Discord.exe', icon: 'discord', color: 'indigo', focused: false, unread: '3' },
  { id: 'explorer', label: 'Explorer', path: 'explorer.exe', icon: 'folder', color: 'amber', focused: false },
  { id: 'browser', label: 'Chrome', path: 'chrome.exe', icon: 'chrome', color: 'sky', focused: true },
  { id: 'spotify', label: 'Spotify', path: 'Spotify.exe', icon: 'spotify', color: 'emerald', focused: false },
  { id: 'settings', label: 'Settings', path: 'ms-settings:', icon: 'settings', color: 'slate', focused: false },
];

export { PLAYLIST } from './bgm-playlist.js';
