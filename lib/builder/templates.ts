export interface BuilderProjectTemplate {
  emoji: string
  title: string
  prompt: string
}

export const BUILDER_PROJECT_TEMPLATES: BuilderProjectTemplate[] = [
  {
    emoji: "🏘️",
    title: "Real estate website",
    prompt:
      "Build a modern, responsive real estate website that allows users to browse, search, and filter property listings. Include a homepage with featured listings, property detail modal, contact form, and an overview panel for managing listings. Add an Arabic/English (RTL/LTR) language toggle and a dark/light theme switcher."
  },
  {
    emoji: "➗",
    title: "Calculator app",
    prompt:
      "Create a fully functional calculator app supporting addition, subtraction, multiplication, division, decimal point, keyboard input, history log, and clear/reset. Show real-time results and handle division-by-zero gracefully. Include a dark/light theme switcher and responsive layout."
  },
  {
    emoji: "📦",
    title: "Admin dashboard",
    prompt:
      "Create a modern admin dashboard with a sidebar, KPI stat cards, interactive SVG/Canvas analytics chart, and a searchable, filterable, paginated data table using mock data and local state. Add a dark/light theme switcher and a clean top navigation bar."
  },
  {
    emoji: "🗂️",
    title: "File manager",
    prompt:
      "Build an interactive file manager with a folder tree, file grid/list toggle, search bar, and options to create folders, rename, or delete items using local state. Include dark/light theme switching and clean iconography."
  },
  {
    emoji: "📺",
    title: "Video platform UI",
    prompt:
      "Build a YouTube-style homepage with mock video cards, category filter pills, collapsible sidebar, search filtering, and a modal video player preview. Include a dark/light theme switcher and responsive grid layout."
  },
  {
    emoji: "🛍️",
    title: "E-commerce store page",
    prompt:
      "Build a polished online store with category filters, search, product grid, quick-view modal, and a working slide-out shopping cart with quantity updates and totals. Include a dark/light theme switcher and mobile-responsive design."
  },
  {
    emoji: "🏡",
    title: "Vacation rentals UI",
    prompt:
      "Create an Airbnb-style listings grid with mock properties, category icons, price/location filters, favorites toggle, and a property detail modal with booking summary. Include dark/light mode support and crisp spacing."
  },
  {
    emoji: "🎵",
    title: "Music player UI",
    prompt:
      "Design a Spotify-style music player with playlist sidebar, featured albums grid, now-playing bar, simulated play/pause progress scrubber, volume slider, and dark mode default with a light mode toggle."
  },
  {
    emoji: "🥡",
    title: "Restaurant landing page",
    prompt:
      "Create an elegant restaurant landing page with a hero banner, interactive menu tabs, About Us story, customer reviews, reservation form with validation, and contact section. Include rich typography and a dark/light theme switcher."
  }
]
