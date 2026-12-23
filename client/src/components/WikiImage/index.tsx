import styles from './WikiImage.module.css';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

import { Skeleton } from '@/components/Skeleton';

import { buildIconUrl } from '@/utils/buildIconUrl';

function Icon({ src, alt }: { src: string; alt: string }) {
  const [status, setStatus] = useState<'pending' | 'loaded' | 'failed'>(
    'pending',
  );
  const [cors, setCors] = useState(true);

  return (
    <div className={styles.frame}>
      {status === 'pending' && <Skeleton height='100%' />}
      {status === 'failed' ? (
        <ImageOff
          size={18}
          aria-hidden='true'
        />
      ) : (
        <img
          key={String(cors)}
          crossOrigin={cors ? 'anonymous' : undefined}
          className={styles.img}
          loading='lazy'
          decoding='async'
          src={src}
          alt={alt}
          onLoad={() => setStatus('loaded')}
          onError={() => (cors ? setCors(false) : setStatus('failed'))}
          style={{ opacity: status === 'loaded' ? 1 : 0 }}
        />
      )}
    </div>
  );
}

export default function WikiImage({
  icon,
  alt,
}: {
  icon?: string;
  alt: string;
}) {
  const src = buildIconUrl(icon);
  return src ? (
    <Icon
      key={src}
      src={src}
      alt={alt}
    />
  ) : null;
}
