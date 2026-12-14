import { LEX, type WordKey } from '../lexicon';
import { usePhotos } from '../photos';
import { Emoji } from './Emoji';

/** Картинка слова: своё фото, если добавлено, иначе эмодзи. Размер берёт из font-size родителя. */
export function Pic({ w, className }: { w: WordKey; className?: string }) {
  const photo = usePhotos()[w];
  return (
    <span className={`pic ${className ?? ''}`} aria-hidden>
      {photo ? <img className="photo" src={photo} alt="" /> : <Emoji e={LEX[w].e} />}
    </span>
  );
}
