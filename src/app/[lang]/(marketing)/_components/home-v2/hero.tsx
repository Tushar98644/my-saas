import { HERO_CTA_ID } from "@/components/site/hero-cta-id";
import { rich } from "@/i18n/rich";
import { getLocale, getMessages, pickMessages } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { CheckResumeLink } from "./check-resume-link";
import { HOME_ANCHORS, type HomeContext, loadHomeContext } from "./context";
import { ExtensionLink } from "./extension-link";
import s from "./hero.module.css";
import {
  ChromePane,
  DECK_NAMESPACES,
  type DeckWords,
  type HeroMessages,
  JobsPane,
  OttoMark,
} from "./hero-panes";
import { HeroPhone } from "./hero-phone";
import { HeroTabList, HeroTabPanel, HeroTabs } from "./hero-tabs";
import { Icon, type IconName } from "./icons";
import { SAMPLE, TAB_KEYS, type TabKey } from "./sample";
import ui from "./ui.module.css";

const TAB_ICONS: Record<TabKey, IconName> = {
  jobs: "search",
  chrome: "puzzle",
};

// The tilted window over 900px: a notch of tabs, a url bar that follows them and the panes.
function HeroStage({ t, ctx, deck }: { t: HeroMessages; ctx: HomeContext; deck: DeckWords }) {
  const tabs = TAB_KEYS.map((key) => ({
    label: t.tabs.long[key],
    icon: <Icon name={TAB_ICONS[key]} />,
  }));
  return (
    <HeroTabs className={s.stage}>
      <div className={s.tabsRow}>
        <HeroTabList label={t.tabs.label} tabs={tabs} />
      </div>
      <div className={s.scale}>
        <div className={s.tilt}>
          <div className={s.bezel}>
            <div className={s.win}>
              <div className={s.winBar} aria-hidden="true">
                <span className={ui.dots}>
                  <i />
                  <i />
                  <i />
                </span>
                <span className={s.sample}>{t.sample.data}</span>
                <div className={s.url}>
                  <Icon name="lock" className={ui.iXs} />
                  {SAMPLE.urls.map((url) => (
                    <span key={url} className={s.urlT}>
                      {url}
                    </span>
                  ))}
                </div>
                <span className={s.barEnd}>
                  <span className={s.ext}>
                    <OttoMark />
                  </span>
                </span>
              </div>
              <div className={s.panes}>
                <HeroTabPanel index={0}>
                  <JobsPane t={t} ctx={ctx} deck={deck} />
                </HeroTabPanel>
                <HeroTabPanel index={1}>
                  <ChromePane t={t} />
                </HeroTabPanel>
              </div>
            </div>
          </div>
        </div>
        <div className={s.fade} />
      </div>
    </HeroTabs>
  );
}

export async function HomeHero() {
  const locale = await getLocale();
  const [t, ctx, words] = await Promise.all([
    getMessages("homeHero"),
    loadHomeContext(),
    pickMessages(locale, DECK_NAMESPACES),
  ]);
  const jobs = `#${HOME_ANCHORS.jobs}`;
  return (
    <section aria-labelledby="hero-title" className={cn(ui.rail, s.hero)}>
      <div className={s.bg} aria-hidden="true" />
      <div className={cn(ui.wrap, s.copy)}>
        <a className={s.announce} href={jobs}>
          <span className={s.tag}>{t.announce.tag}</span>
          <span>{rich(t.announce.text)}</span>
          <Icon name="arrow" className={ui.iSm} />
        </a>
        <h1 id="hero-title" className={s.h1}>
          <span className={s.l1}>{t.title.line1}</span>{" "}
          <span className={s.l2}>{t.title.line2}</span>
        </h1>
        <p className={s.sub}>{rich(t.sub)}</p>
        <div className={cn(ui.ctas, s.ctas)}>
          <CheckResumeLink
            id={HERO_CTA_ID}
            copy={{ check: t.cta.add, continueWith: t.cta.continueWith }}
            className={cn(ui.btn, ui.btnLg, ui.btnPri)}
            trailing={<Icon name="arrow" />}
          />
          <ExtensionLink className={cn(ui.btn, ui.btnLg, ui.btnGhost)} label={t.cta.extension} />
        </div>
        <ul className={s.assure}>
          {Object.values(t.assure).map((line) => (
            <li key={line}>
              <Icon name="check" />
              {line}
            </li>
          ))}
        </ul>
      </div>
      <HeroStage t={t} ctx={ctx} deck={{ locale, messages: words }} />
      <HeroPhone t={t} ctx={ctx} />
    </section>
  );
}
