import { useRef, useState } from 'react';
import { can } from '../access';
import { SHEETS, sheetById, type Sheet, type SheetId } from '../content/printables';
import { t, tp } from '../i18n';
import { LEX, type WordKey } from '../lexicon';
import { fileToPhoto, removePhoto, setPhoto, usePhotos } from '../photos';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { Mark, Section, Segmented, TopBar } from '../ui/kit';
import { Pic } from '../ui/Pic';
import type { Lang } from '../types';

const PlusLock = () => <span className="plus-tag locked"><Icon name="lock" size={13} />Plus</span>;

/** Группы слов для своих фото («Сначала → потом» повторяет распорядок — не дублируем). */
const PHOTO_GROUPS = SHEETS.filter((s) => s.id !== 'firstthen');

/** «Для дома»: распечатки и свои фото. Всё хранится и печатается на устройстве. */
export function HomeTools({ onBack, onPrint, onPlus }: { onBack: () => void; onPrint: (id: SheetId) => void; onPlus: () => void }) {
  const { lang, access } = useStore();
  const photos = usePhotos();
  const canPrint = can('printables', access);
  const canPhoto = can('ownPhotos', access);
  const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<WordKey | null>(null);
  const [error, setError] = useState(false);

  const pick = (w: WordKey) => {
    if (!canPhoto) return onPlus();
    setTarget(w);
    setError(false);
    input.current?.click();
  };
  const onFile = async (f: File | undefined) => {
    if (!f || !target) return;
    try {
      if (!setPhoto(target, await fileToPhoto(f))) setError(true);
    } catch {
      setError(true);
    }
    if (input.current) input.current.value = '';
  };

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={t(lang, 'homeTools')} />
      <p className="muted">{t(lang, 'toolsIntro')}</p>

      <Section title={t(lang, 'printSection')}>
        {SHEETS.map((s) => (
          <button key={s.id} className="row-item" onClick={() => (canPrint ? onPrint(s.id) : onPlus())}>
            <span className="row-ic"><Icon name={s.icon} size={20} /></span>
            <span className="row-main">{s.title[lang]}<small>{s.hint[lang]}</small></span>
            {canPrint ? <Icon name="chevron" size={20} /> : <PlusLock />}
          </button>
        ))}
      </Section>

      <Section title={t(lang, 'photosSection')} action={!canPhoto ? <PlusLock /> : undefined}>
        <p className="under" style={{ paddingTop: 12 }}>{t(lang, 'photosHint')}</p>
        {error && <p className="note sun" style={{ margin: '0 12px 12px' }}><Icon name="info" size={18} />{t(lang, 'photoError')}</p>}
        {PHOTO_GROUPS.map((g) => (
          <div key={g.id} className="ph-group">
            <h3>{g.title[lang]}</h3>
            <div className="ph-grid">
              {g.words.map((w) => (
                <div key={w} className={`ph-tile ${photos[w] ? 'has' : ''}`}>
                  <button className="ph-pick" onClick={() => pick(w)} aria-label={`${t(lang, photos[w] ? 'photoChange' : 'photoAdd')}: ${LEX[w][lang]}`}>
                    <Pic w={w} className="ph-pic" />
                    <small>{LEX[w][lang]}</small>
                    {!photos[w] && canPhoto && <span className="ph-add"><Icon name="plus" size={14} /></span>}
                  </button>
                  {photos[w] && (
                    <button className="ph-del" onClick={() => removePhoto(w)} aria-label={`${t(lang, 'photoRemove')}: ${LEX[w][lang]}`}>
                      <Icon name="close" size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      </Section>
      <p className="note"><Icon name="shield" size={18} />{t(lang, 'photosLocal')}</p>
    </main>
  );
}

const FT_LABEL: Record<Lang, [string, string]> = { ru: ['Сначала', 'Потом'], kk: ['Алдымен', 'Содан кейін'] };

function SheetBody({ sheet, words, lang, size }: { sheet: Sheet; words: WordKey[]; lang: Lang; size: 'big' | 'mid' }) {
  const cut = (list: WordKey[]) => (
    <div className={`cut-grid ${size}`}>
      {list.map((w) => (
        <div key={w} className="cut"><Pic w={w} className="cut-pic" /><span>{LEX[w][lang]}</span></div>
      ))}
    </div>
  );
  if (sheet.layout === 'strip')
    return (
      <ol className={`strip ${size}`}>
        {words.map((w) => (
          <li key={w}><Pic w={w} className="cut-pic" /><span>{LEX[w][lang]}</span><i aria-hidden /></li>
        ))}
      </ol>
    );
  if (sheet.layout === 'firstthen')
    return (
      <>
        <div className="ft-board">
          <div><b>{FT_LABEL[lang][0]}</b></div>
          <span aria-hidden>→</span>
          <div><b>{FT_LABEL[lang][1]}</b></div>
        </div>
        {cut(words)}
      </>
    );
  return cut(words);
}

/** Лист для печати: выбор слов (для расписания), язык подписей, размер. */
export function PrintSheet({ id, onBack, onPlus, onTools }: { id: SheetId; onBack: () => void; onPlus: () => void; onTools: () => void }) {
  const { lang, child, access } = useStore();
  const sheet = sheetById(id);
  const [sl, setSl] = useState<Lang>(child?.childLang ?? lang);
  const [size, setSize] = useState<'big' | 'mid'>('big');
  const [chosen, setChosen] = useState<WordKey[]>(sheet?.preset ?? sheet?.words ?? []);
  if (!sheet) return null;

  if (!can('printables', access))
    return (
      <main className="screen">
        <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={sheet.title[lang]} />
        <p className="note sun"><Icon name="lock" size={18} />{t(lang, 'printLocked')}</p>
        <button className="btn primary big" onClick={onPlus}><Icon name="star" size={20} />{t(lang, 'openInPlus')}</button>
      </main>
    );

  const words = sheet.words.filter((w) => chosen.includes(w));
  const toggle = (w: WordKey) => setChosen(chosen.includes(w) ? chosen.filter((x) => x !== w) : [...chosen, w]);

  return (
    <main className="screen">
      <div className="no-print">
        <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={sheet.title[lang]} />
        <Section title={tp(lang, 'sheetWords', { n: words.length })}>
          <div className="chips-wrap">
            {sheet.words.map((w) => (
              <button key={w} className={`chip ${chosen.includes(w) ? 'sel' : ''}`} aria-pressed={chosen.includes(w)} onClick={() => toggle(w)}>
                <Pic w={w} /> {LEX[w][lang]}
              </button>
            ))}
          </div>
        </Section>
        <div className="rep-controls">
          <Segmented<Lang> value={sl} onChange={setSl} label={t(lang, 'sheetLang')} options={[['ru', 'Рус'], ['kk', 'Қаз']]} />
          <Segmented<'big' | 'mid'> value={size} onChange={setSize} label={t(lang, 'sheetSize')} options={[['big', t(lang, 'sizeBig')], ['mid', t(lang, 'sizeMid')]]} />
        </div>
        <button className="btn primary big" disabled={!words.length} onClick={() => window.print()}><Icon name="book" size={20} />{t(lang, 'reportPrint')}</button>
        <button className="note sun plus-nudge" onClick={onTools}><Icon name="smile" size={18} /><span>{t(lang, 'photosTip')}</span><Icon name="chevron" size={18} /></button>
        <p className="muted" style={{ marginTop: 18 }}>{t(lang, 'sheetPreview')}</p>
      </div>

      <article className="sheet" lang={sl}>
        <header className="rep-head">
          <Mark size={32} />
          <div><h1>{sheet.title[sl]}</h1>{child?.name.trim() && <p>{child.name.trim()}</p>}</div>
        </header>
        <SheetBody sheet={sheet} words={words} lang={sl} size={size} />
        <footer className="rep-foot"><p>{sheet.howTo[sl]}</p><p>Shuaq</p></footer>
      </article>
    </main>
  );
}
