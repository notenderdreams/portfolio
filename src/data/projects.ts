import { ProjectItem, SmallProject } from '../types';

// Top grid: the main work
export const projects: ProjectItem[] = [
  {
    id: 'nour',
    size: 'lg',
    num: '01',
    title: 'Nour',
    description: 'High-performance incremental build system written in C. Engineered for minimal overhead, fast dependency graph resolution, and low-level compilation workflows.',
    tags: ['C', 'Build System', 'Systems Programming'],
    category: 'Low-Level Systems',
    githubUrl: 'https://github.com/notenderdreams/nour-prototype',
  },
  {
    id: 'voidcrate',
    size: 'wide',
    num: '02',
    title: 'VoidCrate',
    titleSegments: [
      { text: 'Void', hasSpaceAfter: false },
      { text: 'Crate', hasSpaceAfter: false },
    ],
    description: 'High-performance Unreal Engine asset manager solving asset duplication, disk bloat, and cache optimization across large development pipelines.',
    tags: ['UE5', 'Tauri', 'Rust'],
    category: 'Asset Infrastructure',
    githubUrl: 'https://github.com/notenderdreams/Voidcrate',
    isPrototype: true,
    prototypeLabel: 'Early Prototype Build',
    prototypeImages: [
      {
        src: '/images/projects/voidcrate_home.webp',
        alt: 'VoidCrate Home Dashboard Prototype',
        title: 'Home & Storage Analytics',
        caption: 'Storage overview, duplicate detection, and quick-launch workspaces.',
      },
      {
        src: '/images/projects/voidcrate_assets.webp',
        alt: 'VoidCrate Asset Library Prototype',
        title: 'Asset Library & Cache Engine',
        caption: 'Asset inspection, dependency tracking, and cross-project asset resolution.',
      },
      {
        src: '/images/projects/voidcrate_projects.webp',
        alt: 'VoidCrate Projects Pipeline Prototype',
        title: 'Project Pipeline & Sync',
        caption: 'Multi-project repository synchronization with centralized cache management.',
      },
    ],
  },
  {
    id: 'rtqlate',
    size: 'lg',
    num: '03',
    title: 'RTQLATE',
    description: 'Hybrid task manager and mind map engineered for AI workflows. Recursively decomposes complex objectives into persistent sub-tasks across autonomous sessions.',
    tags: ['Rust', 'Tauri', 'TypeScript', 'AI Workflows'],
    category: 'Task Management',
    githubUrl: 'https://github.com/notenderdreams/rtqlate',
  },
  {
    id: 'cinnabar',
    size: 'wide',
    num: '04',
    title: 'Cinnabar',
    titleSegments: [
      { text: 'Cinna', hasSpaceAfter: false },
      { text: 'bar', hasSpaceAfter: false },
    ],
    description: 'Ultra-lightweight PDF reader (<10MB binary) and dual-page workspace with built-in AI assistance for querying selected passages directly.',
    tags: ['Rust', 'Tauri', 'AI Assistance'],
    category: 'PDF & Annotation Engine',
    githubUrl: 'https://github.com/notenderdreams/Cinnabar',
  },
  {
    id: 'ov1',
    num: '05',
    title: 'OV1',
    description: 'AI-first slide editor. Slides are HTML; annotate elements on the canvas and the AI applies your notes as edit ops through the Claude Code CLI, no API keys.',
    tags: ['Rust', 'Tauri', 'React', 'MCP'],
    category: 'Slide Editor',
    githubUrl: 'https://github.com/notenderdreams/OV1',
  },
];

const gh = (repo: string) => `https://github.com/notenderdreams/${repo}`;

// Fill tiles under the selected works, in this order
export const moreProjects: SmallProject[] = [
  { name: 'Qwerkeys', blurb: 'Turns keystrokes into MIDI notes in real time through a virtual port any DAW can read.', lang: 'Rust', url: gh('Qwerkeys') },
  { name: 'sit', blurb: 'Structured interactive git: pick files, pick a commit type, write the message.', lang: 'Rust', url: gh('sit') },
  { name: 'spade', blurb: 'Save and run reusable command shortcuts with templated arguments.', lang: 'Go', url: gh('spade') },
  { name: 'xorb', blurb: 'Bundles a project tree into one Markdown blob for LLMs.', lang: 'Rust', url: gh('xorb') },
  { name: 'Hermitcrab', blurb: 'Add AI to an app through the coding agent the user already has installed.', lang: 'Rust', url: gh('hermitcrab') },
  { name: 'vssd1306', blurb: 'Virtual SSD1306 OLED driver with a wgpu window to simulate the panel.', lang: 'Rust', url: gh('vssd1306') },
  { name: 'dryve', blurb: 'Pull and sync public Google Drive folders from the terminal.', lang: 'Rust', url: gh('dryve') },
];
