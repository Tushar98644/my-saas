/** @jsxImportSource @/lean */
import { describe, expect, it } from "vitest";
import { raw } from "./jsx-runtime";

function Greeting({ name }: { name: string }) {
  return (
    <p class="x" data-a="a b" data-on>
      Hi {name} &amp; <b>you</b>
      <img src="/a.svg" alt="" />
    </p>
  );
}

describe("the lean JSX runtime (the one-file pragma check, REPORT.md 5 B1)", () => {
  it("renders a template to escaped HTML, quoting attributes only where needed", () => {
    expect(String(<Greeting name="<Otto>" />)).toBe(
      '<p class=x data-a="a b" data-on>Hi &lt;Otto&gt; &amp; <b>you</b><img src=/a.svg alt=""></p>',
    );
  });

  it("leaves out optional end tags, skips empty values, and keeps raw() markup as it is", () => {
    const list = (
      <ul>
        {["a", "b"].map((item) => (
          <li hidden={false} title={undefined}>
            {item}
          </li>
        ))}
        {raw("<li>c")}
      </ul>
    );
    expect(String(list)).toBe("<ul><li>a<li>b<li>c</ul>");
    expect(String(<a href='x"y&z'>q</a>)).toBe('<a href="x&quot;y&amp;z">q</a>');
  });
});
