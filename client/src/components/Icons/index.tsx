import type { ComponentType, SVGProps } from 'react';
import {
  ChevronDown as PixelChevronDown,
  ChevronUp as PixelChevronUp,
  ChevronsVertical,
  Close as PixelClose,
  CopyX as PixelCopyX,
  Discord as PixelDiscord,
  Download as PixelDownload,
  ExternalLink as PixelExternalLink,
  Github,
  Heart as PixelHeart,
  Home as PixelHome,
  Skull as PixelSkull,
  Trash as PixelTrash,
  TrendingUp as PixelTrendingUp,
  Upload as PixelUpload,
  WarningDiamond,
} from 'pixelarticons/react';

export type TIconProps = SVGProps<SVGSVGElement> & { size?: number };

const createIcon = (Svg: ComponentType<SVGProps<SVGSVGElement>>) =>
  function Icon({ size = 24, ...props }: TIconProps) {
    return (
      <Svg
        aria-hidden='true'
        width={size}
        height={size}
        {...props}
      />
    );
  };

export const PixelSvg = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    viewBox='0 0 24 24'
    fill='currentColor'
    {...props}
  />
);

const drawIcon = (...paths: string[]) =>
  createIcon((props) => (
    <PixelSvg {...props}>
      <path d={paths.join('')} />
    </PixelSvg>
  ));

export const HEART_PATH =
  'M13 22h-2v-2h2v2Zm-2-2H9v-2h2v2Zm4 0h-2v-2h2v2Zm-6-2H7v-2h2v2Zm8 0h-2v-2h2v2ZM7 16H5v-2h2v2Zm12 0h-2v-2h2v2ZM5 14H3v-2h2v2Zm16 0h-2v-2h2v2ZM3 12H1V6h2v6Zm20 0h-2V6h2v6ZM13 8h-2V6h2v2ZM5 6H3V4h2v2Zm6 0H9V4h2v2Zm4 0h-2V4h2v2Zm6 0h-2V4h2v2ZM9 4H5V2h4v2Zm10 0h-4V2h4v2Z';
export const CLOSE_PATH =
  'M5 5h2v2H5zM7 7h2v2H7zM9 9h2v2H9zM11 11h2v2h-2zM13 13h2v2h-2zM15 15h2v2h-2zM17 17h2v2h-2zM17 5h2v2h-2zM15 7h2v2h-2zM13 9h2v2h-2zM9 13h2v2H9zM7 15h2v2H7zM5 17h2v2H5z';
const COPY_PATH =
  'M8 6h12v2H8zM4 2h12v2H4zm2 6h2v12H6zM2 4h2v12H2zm6 16h12v2H8zM20 8h2v12h-2zm-4-4h2v2h-2zM4 16h2v2H4z';

export const ChevronDown = createIcon(PixelChevronDown);
export const ChevronUp = createIcon(PixelChevronUp);
export const ChevronsUpDown = createIcon(ChevronsVertical);
export const Close = createIcon(PixelClose);
export const CopyX = createIcon(PixelCopyX);
export const Discord = createIcon(PixelDiscord);
export const Download = createIcon(PixelDownload);
export const ExternalLink = createIcon(PixelExternalLink);
export const GitHub = createIcon(Github);
export const Heart = createIcon(PixelHeart);
export const Home = createIcon(PixelHome);
export const Skull = createIcon(PixelSkull);
export const Trash = createIcon(PixelTrash);
export const TrendingUp = createIcon(PixelTrendingUp);
export const Upload = createIcon(PixelUpload);
export const Warning = createIcon(WarningDiamond);

export const Command = drawIcon(
  'M8 4h2v16H8zM14 4h2v16h-2zM4 8h16v2H4zM4 14h16v2H4z',
  'M4 2h4v2H4zM2 4h2v4H2zM16 2h4v2h-4zM20 4h2v4h-2z',
  'M4 20h4v2H4zM2 16h2v4H2zM16 20h4v2h-4zM20 16h2v4h-2z',
);
export const CopyCheck = drawIcon(
  COPY_PATH,
  'M10 13h2v2h-2zM12 15h2v2h-2zM14 13h2v2h-2zM16 11h2v2h-2z',
);
export const Equal = drawIcon('M4 8h16v2H4zM4 14h16v2H4z');
export const HeartFilled = drawIcon(
  'M5 2h4v2h2v2h2V4h2V2h4v2h2v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3v-2H1V6h2V4h2z',
);
export const HeartMinus = drawIcon(HEART_PATH, 'M8 11h8v2H8z');
export const HeartPlus = drawIcon(
  HEART_PATH,
  'M11 10h2v2h2v2h-2v2h-2v-2H9v-2h2z',
);
export const ImageOff = drawIcon(
  'M2 2h2v2H2zM4 4h2v2H4zM6 6h2v2H6zM8 8h2v2H8zM10 10h2v2h-2zM12 12h2v2h-2z',
  'M14 14h2v2h-2zM16 16h2v2h-2zM18 18h2v2h-2zM20 20h2v2h-2z',
  'M8 2h12v2H8zM20 4h2v12h-2zM2 8h2v12H2zM4 20h12v2H4zM14 8h2v2h-2zM6 14h2v2H6z',
);
export const TrendingDown = drawIcon(
  'M2 6h2v2H2zM4 8h2v2H4zM12 8h2v2h-2zM6 10h2v2H6zM10 10h2v2h-2zM14 10h2v2h-2z',
  'M8 12h2v2H8zM16 12h2v2h-2zM22 18v-8h-2v4h-2v2h-4v2z',
);
export const TrendingUpDown = drawIcon(
  'M2 11h2v2h-2zM4 9h2v2h-2zM6 7h2v2h-2zM8 9h2v2h-2zM10 11h2v2h-2zM12 9h2v2h-2zM14 7h2v2h-2zM16 5h2v2h-2zM18 3h2v2h-2zM14 15h2v2h-2zM16 17h2v2h-2zM18 19h2v2h-2zM16 1h6v6h-2V3h-4zM22 23h-6v-2h4v-4h2z',
);
