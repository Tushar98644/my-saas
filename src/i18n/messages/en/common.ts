// Words shared by every page.
export default {
  skipToContent: "Skip to content",
  // The mascot's name as a picture's text, where no pose is described.
  otto: "Otto the otter",
  // A clip's play and pause buttons.
  video: { play: "Play", pause: "Pause" },
  // src/config/brand.ts in this language: the site's default title and description.
  brand: {
    tagline: "Your whole job hunt, in one place.",
    description:
      "Otto finds jobs that fit your resume every day. His Chrome extension shows your match on any job post and fills in the application for you to check and send.",
  },
  // The toast region and its close button (src/components/ui/toast.tsx), drawn by the root layout.
  toast: { region: "Notifications", dismiss: "Dismiss" },
} as const;
