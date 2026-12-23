const SANS = '"Not Found Sans","Not Found Sans Fallback"';
const DISPLAY = '"Not Found Display","Not Found Display Fallback"';

// The faces are declared in globals.css, so a not-found page adds no font stylesheet or preload to any page. The first
// two variables are the app's (font-sans, font-display); site-v2.css reads the others for the frame.
export function NotFoundFonts() {
  return (
    <style href="not-found-fonts" precedence="default">
      {`:root{--font-inter:${SANS};--font-garamond:${DISPLAY};--font-site-sans:${SANS};--font-site-title:${DISPLAY};--font-site-mono:ui-monospace,SFMono-Regular,Menlo,monospace}`}
    </style>
  );
}
