import { CLOSE_PATH } from '@/components/Icons';
import FrameIcon from '@/components/Icons/FrameIcon';

const FRAMES = [
  'M13 11h7v2h-7v7h-2v-7H4v-2h7V4h2v7Z',
  'M11 7h2v10h-2zM7 11h10v2H7zM13 4h2v3h-2zM17 13h3v2h-3zM9 17h2v3H9zM4 9h3v2H4z',
  'M11 9h2v6h-2zM9 11h6v2H9zM13 7h2v2h-2zM15 5h2v2h-2zM15 13h2v2h-2zM17 15h2v2h-2zM9 15h2v2H9zM7 17h2v2H7zM7 9h2v2H7zM5 7h2v2H5z',
  CLOSE_PATH,
];

const AnimatedPlusIcon = ({ isOpen }: { isOpen: boolean }) => (
  <FrameIcon
    frames={FRAMES}
    isOpen={isOpen}
  />
);

export default AnimatedPlusIcon;
