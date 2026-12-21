// next/font for the light pages: the classes and faces are written in ../fonts.css.
type Face = { variable?: string; declarations?: { prop: string; value: string }[] };

const face = (family: string) => (options: Face) => ({
  className: "",
  variable: options.variable ? `f${options.variable}` : "",
  style: { fontFamily: `${family}, "${family} Fallback"` },
});

export default function localFont(options: Face) {
  const named = options.declarations?.find(({ prop }) => prop === "font-family")?.value;
  return face(named === "newsreader" ? "Newsreader" : "Geist")(options);
}
export const Geist_Mono = face('"Geist Mono"');
export const Kalam = face("Kalam");
