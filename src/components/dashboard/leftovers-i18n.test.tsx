import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { chosenFormatLines } from "@/components/formats/chosen-format-note";
import { FeedbackButton } from "@/components/feedback/feedback-button";
import { Label } from "@/components/ui/label";
import { loadMessages } from "@/i18n/messages";
import { withMessages } from "@/i18n/messages-testing";
import { voiceProblemCopy } from "@/lib/voice/problems";

vi.mock("@/components/account/pro-tools", () => ({ useProTools: () => false }));

describe("dashboard leftovers in Spanish", () => {
  it("words the chosen-format note", async () => {
    const { chosen } = await loadMessages("es", "formats");
    expect(chosenFormatLines("modern", false, chosen).detail).toBe(
      "Modern es un formato de Pro, así que en Free tu descarga sale en Classic.",
    );
  });

  it("draws shared controls from the ui namespace", async () => {
    const html = renderToStaticMarkup(
      await withMessages(
        "es",
        ["ui"],
        <>
          <FeedbackButton />
          <Label optional>Ciudad</Label>
        </>,
      ),
    );
    expect(html).toContain("Enviar comentarios");
    expect(html).toContain(" (opcional)");
    expect(html).not.toContain("Send feedback");
  });

  it("words voice problems in Spanish", async () => {
    const ui = await loadMessages("es", "ui");
    expect(voiceProblemCopy({ code: "no-speech" }, ui.voice.problems).title).toBe(
      "Otto no oyó nada",
    );
  });
});
