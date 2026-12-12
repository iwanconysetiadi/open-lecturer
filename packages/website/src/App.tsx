import React, { useEffect, useState } from 'react';
import { Button } from '@arco-design/web-react';
import { ArrowRight, Apple, BookOpen, Check, Close, Code, FolderOpen, Github, Heart, Lightning, MenuUnfold } from './icons';
import { LinuxIcon, WindowsIcon } from './PlatformIcons';
import { EN, ID, type Language } from './copy';
import { splitRemaining, useLaunchRemaining } from './launch';
import ResearchScene from './ResearchScene';
import { useExperience } from './useExperience';
import ProductGallery from './sections/ProductGallery';
import DesktopPet from './sections/DesktopPet';
import DownloadsSection from './sections/DownloadsSection';
import GetStarted from './sections/GetStarted';
import AssistantsCatalog from './sections/AssistantsCatalog';
import sectionStyles from './sections/sections.module.css';

const SECTION_IDS = ['workspace', 'platform', 'assistants', 'downloads'];

type Platform = 'windows' | 'macos' | 'linux';
type Release = { published: boolean } & Record<Platform, { url: string | null }>;
declare const __DESKTOP_RELEASE__: Release;
const RELEASE = __DESKTOP_RELEASE__;
const BRIEF_URL = './docs/Open-Lecturer-Tech-Brief-v1.pdf';
const TIP_URL = 'https://trakteer.id/open-lecturer/tip';
const REPO_URL = 'https://github.com/iwanconysetiadi/open-lecturer';
const PLATFORM_CHIPS: Array<{ key: Platform; label: string; Icon: typeof WindowsIcon }> = [
  { key: 'windows', label: 'Windows', Icon: WindowsIcon },
  { key: 'macos', label: 'macOS', Icon: Apple },
  { key: 'linux', label: 'Linux', Icon: LinuxIcon },
];

function InstallerChips({ className, releaseSoon }: { className: string; releaseSoon: string }): React.ReactElement {
  const launched = useLaunchRemaining() <= 0;
  return (
    <nav className={`hero-chips ${className}`} aria-label='Installers'>
      {PLATFORM_CHIPS.map(({ key, label, Icon }) => {
        const url = RELEASE[key].url;
        const ready = launched && RELEASE.published && !!url?.startsWith('https://');
        return (
          <a
            key={key}
            className={`hero-chip${ready ? ' is-ready' : ''}`}
            href={ready ? url! : '#downloads'}
            title={ready ? undefined : releaseSoon}
          >
            <Icon size={14} />
            {label}
          </a>
        );
      })}
      <a className='hero-chip is-ready' href={REPO_URL} target='_blank' rel='noreferrer'>
        <Github size={14} />
        GitHub
      </a>
    </nav>
  );
}

function HeroCountdown({ label, units }: { label: string; units: readonly string[] }): React.ReactElement | null {
  const remaining = useLaunchRemaining();
  if (remaining <= 0) return null;
  const t = splitRemaining(remaining);
  const cells = [t.d, t.h, t.m, t.s];
  return (
    <div className='hero-countdown' role='timer' aria-live='off'>
      <span className='hero-countdown-label'>{label}</span>
      <span className='hero-countdown-time'>
        {cells.map((v, i) => (
          <span key={i}>
            <b>{String(v).padStart(2, '0')}</b>
            {units[i]}
          </span>
        ))}
      </span>
    </div>
  );
}

function readLanguage(): Language {
  try {
    return window.localStorage.getItem('ol-website-language') === 'id' ? 'id' : 'en';
  } catch {
    return 'en';
  }
}

function showWorkspace(): void {
  document.getElementById('workspace')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

export default function App(): React.ReactElement {
  const activeSection = useExperience(SECTION_IDS);
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [menuOpen, setMenuOpen] = useState(false);
  const copy = language === 'id' ? ID : EN;

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `Open Lecturer — ${copy.badge}`;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute('content', copy.heroBody);
    try {
      window.localStorage.setItem('ol-website-language', language);
    } catch {
      /* Storage can be unavailable in private browsers. */
    }
  }, [language, copy]);

  return (
    <>
      <a className='skip-link' href='#workspace'>
        {copy.skipToWorkspace}
      </a>
      <header className='site-header'>
        <div className='container header-inner'>
          <div className='brand-group'>
            <a href='#top' className='brand' aria-label='Open Lecturer'>
              <picture>
                <source srcSet='./brand/logo-368.webp 1x, ./brand/logo-552.webp 2x' type='image/webp' />
                <img src='./brand/logo-368.png' alt='Open Lecturer' width='368' height='87' />
              </picture>
            </a>
            <a className='support-pill' href={TIP_URL} target='_blank' rel='noopener noreferrer'>
              <Heart size={13} />
              {copy.support}
            </a>
          </div>
          <nav className='desktop-nav' aria-label={copy.nav[0]}>
            {copy.nav.map((label, i) => (
              <a
                href={`#${SECTION_IDS[i]}`}
                key={label}
                aria-current={activeSection === SECTION_IDS[i] ? 'location' : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className='header-actions'>
            <Button
              type='text'
              className='language-button'
              aria-label={copy.language}
              onClick={() => setLanguage(language === 'en' ? 'id' : 'en')}
            >
              {language.toUpperCase()}
            </Button>
            <Button
              type='primary'
              className='site-button header-cta'
              onClick={() => document.getElementById('downloads')?.scrollIntoView({ behavior: 'smooth' })}
            >
              {copy.download}
            </Button>
            <Button
              type='text'
              className='mobile-menu-button'
              icon={menuOpen ? <Close size={21} /> : <MenuUnfold size={21} />}
              aria-label={menuOpen ? copy.closeMenu : copy.openMenu}
              aria-expanded={menuOpen}
              aria-controls='mobile-navigation'
              onClick={() => setMenuOpen(!menuOpen)}
            />
          </div>
        </div>
        {menuOpen && (
          <nav id='mobile-navigation' className='mobile-nav' aria-label={copy.openMenu}>
            {copy.nav.map((label, i) => (
              <a href={`#${SECTION_IDS[i]}`} key={label} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
            <Button
              type='primary'
              className='site-button'
              onClick={() => {
                setMenuOpen(false);
                document.getElementById('downloads')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {copy.download}
            </Button>
          </nav>
        )}
      </header>

      <main id='top'>
        <section className='hero container'>
          <InstallerChips className='hero-chips-corner' releaseSoon={copy.releaseSoon} />
          <HeroCountdown label={copy.launchIn} units={copy.launchUnits} />
          <div className='hero-copy'>
            <div className='hero-badges'>
              <div className='hero-badge'>
                <span className='badge-mark'>
                  <BookOpen size={13} />
                </span>
                {copy.badge}
              </div>
              <a className='hero-brief' href={BRIEF_URL} target='_blank' rel='noreferrer'>
                <BookOpen size={13} />
                {copy.readBrief}
              </a>
              <InstallerChips className='hero-chips-inline' releaseSoon={copy.releaseSoon} />
            </div>
            <h1>
              {copy.heroTitle}
              <br />
              <em>{copy.heroEmphasis}</em>
            </h1>
            <p className='hero-description'>{copy.heroBody}</p>
            <div className='hero-actions'>
              <Button type='primary' className='site-button site-button--large' onClick={() => showWorkspace()}>
                {copy.explore}
              </Button>
              <a className='secondary-link' href='#assistants'>
                {copy.meetTeam}
                <ArrowRight size={15} aria-hidden='true' />
              </a>
            </div>
            <p className='hero-footnote'>
              <Check size={14} />
              {copy.heroNote}
            </p>
            <DesktopPet copy={copy} />
          </div>
          <ResearchScene copy={copy} />
          <div className='proof-strip' data-reveal>
            {copy.proofValues.map((value, i) => (
              <div key={value}>
                <strong>{value}</strong>
                <span>{copy.proofLabels[i]}</span>
              </div>
            ))}
          </div>
        </section>

        <section className='team-section section-space container' id='assistants'>
          <div className='section-heading' data-reveal>
            <div>
              <p className='eyebrow'>{copy.teamEyebrow}</p>
              <h2>
                {copy.teamTitle}
                <br />
                <em>{copy.teamEmphasis}</em>
              </h2>
            </div>
            <p className='section-description'>{copy.teamBody}</p>
          </div>
          <AssistantsCatalog copy={copy} language={language} />
        </section>

        <ProductGallery copy={copy} />

        <section className={`container section-space ${sectionStyles.platformSection}`} id='platform'>
          <div className='section-heading'>
            <p className='eyebrow'>{copy.platformEyebrow}</p>
            <h2>{copy.platformTitle}</h2>
          </div>
          <div className={sectionStyles.platformGrid}>
            {copy.platformTitles.map((title, index) => (
              <article key={title}>
                <span className={sectionStyles.micro}>{copy.platformLabels[index]}</span>
                {index === 0 && (
                  <div className={sectionStyles.providerLogos}>
                    {[
                      ['openai', 'OpenAI'],
                      ['anthropic', 'Anthropic'],
                      ['googlegemini', 'Gemini'],
                      ['deepseek', 'DeepSeek'],
                      ['xai', 'xAI'],
                      ['mistral', 'Mistral'],
                      ['qwen', 'Qwen'],
                    ].map(([logo, name]) => (
                      <span key={logo}>
                        <img src={`./integrations/${logo}.svg`} alt='' width='28' height='28' />
                        <span>{name}</span>
                      </span>
                    ))}
                    <span className={sectionStyles.providerMore} aria-label={copy.platformMoreProviders}>
                      <strong>{copy.platformMoreCount}</strong>
                      <span>{copy.platformMoreLabel}</span>
                    </span>
                  </div>
                )}
                {index === 1 && (
                  <div className={sectionStyles.skillTags}>
                    {copy.platformSkills.map((skill) => (
                      <span key={skill}>
                        <Lightning size={14} aria-hidden='true' />
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                {index === 2 && (
                  <div className={sectionStyles.connectionMap} role='img' aria-label={copy.platformConnectionLabel}>
                    <div className={sectionStyles.connectionHub}>
                      <img src='./brand/brand-84.webp' alt='' width='42' height='42' />
                    </div>
                    <div className={sectionStyles.connectionNodes}>
                      <span>
                        <img src='./integrations/zotero.svg' alt='' width='24' height='24' />
                        Zotero
                      </span>
                      <span>
                        <FolderOpen size={24} aria-hidden='true' />
                        {copy.platformFiles}
                      </span>
                      <span>
                        <Code size={24} aria-hidden='true' />
                        MCP
                      </span>
                    </div>
                  </div>
                )}
                <h3>{title}</h3>
                <p>{copy.platformBodies[index]}</p>
              </article>
            ))}
          </div>
        </section>

        <GetStarted copy={copy} />

        <DownloadsSection copy={copy} />
      </main>

      <footer className='site-footer container'>
        <div className='footer-top'>
          <div>
            <a href='#top' className='brand'>
              <picture>
                <source srcSet='./brand/logo-368.webp 1x, ./brand/logo-552.webp 2x' type='image/webp' />
                <img src='./brand/logo-368.png' alt='Open Lecturer' width='368' height='87' />
              </picture>
            </a>
          </div>
          <nav aria-label={copy.nav[0]}>
            {copy.nav.map((label, i) => (
              <a href={`#${SECTION_IDS[i]}`} key={label}>
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className='footer-bottom'>
          <span>{copy.footerCredit}</span>
          <a href='#top'>{copy.footerTop}</a>
        </div>
        <div className='footer-signature'>
          <span className='footer-signature-mark'>ICS</span>
          <span className='footer-signature-divider' aria-hidden='true'>
            |
          </span>
          <span>© 2026 Open Lecturer</span>
        </div>
      </footer>
    </>
  );
}
